import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const MAX_FILLS_PER_RESPONSE = 2000;
const INITIAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_WINDOW_MS = 60 * 1000;
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

type HyperliquidFill = {
  tid: number;
  hash: string;
  time: number;
  coin: string;
  closedPnl: string;
  fee: string;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function fetchFills(wallet: string, startTime: number, endTime: number): Promise<HyperliquidFill[]> {
  const response = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "userFillsByTime",
      user: wallet,
      startTime,
      endTime
    })
  });
  if (!response.ok) throw new Error(`Hyperliquid API returned HTTP ${response.status}`);

  const fills = await response.json();
  if (!Array.isArray(fills)) throw new Error("Hyperliquid API returned an invalid fills response");
  if (fills.length < MAX_FILLS_PER_RESPONSE) return fills;
  if (endTime - startTime <= MIN_WINDOW_MS) {
    throw new Error("Too many fills in the smallest supported time window; sync was stopped to avoid missing records.");
  }

  const middle = Math.floor((startTime + endTime) / 2);
  const older = await fetchFills(wallet, startTime, middle);
  const newer = await fetchFills(wallet, middle + 1, endTime);
  return older.concat(newer);
}

async function fetchAccountFills(wallet: string, startTime: number, endTime: number) {
  const fills: HyperliquidFill[] = [];
  for (let windowStart = startTime; windowStart < endTime; windowStart += INITIAL_WINDOW_MS) {
    const windowEnd = Math.min(windowStart + INITIAL_WINDOW_MS - 1, endTime);
    fills.push(...await fetchFills(wallet, windowStart, windowEnd));
  }
  return fills;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ error: "Supabase function environment is incomplete" }, 500);
  }
  if (!token) return jsonResponse({ error: "Authentication required" }, 401);

  const admin = createClient(supabaseUrl, serviceRoleKey);
  let accounts: { user_id: string; wallet_address: string; sync_from: string; last_synced_at: string | null }[] = [];

  if (token === serviceRoleKey) {
    const { data, error } = await admin.from("hyperliquid_accounts")
      .select("user_id, wallet_address, sync_from, last_synced_at");
    if (error) return jsonResponse({ error: `Could not load configured accounts: ${error.message}` }, 500);
    accounts = data || [];
  } else {
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } }
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return jsonResponse({ error: "Invalid authentication" }, 401);

    const { data, error } = await userClient.from("hyperliquid_accounts")
      .select("user_id, wallet_address, sync_from, last_synced_at")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return jsonResponse({ error: `Could not load account settings: ${error.message}` }, 500);
    if (!data) return jsonResponse({ error: "Save a Hyperliquid wallet address before syncing" }, 400);
    accounts = [data];
  }

  let fillsUpserted = 0;
  for (const account of accounts) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(account.wallet_address)) {
      return jsonResponse({ error: `Invalid wallet address configured for user ${account.user_id}` }, 400);
    }

    const startTime = account.last_synced_at
      ? Math.max(Date.parse(`${account.sync_from}T00:00:00+08:00`), Date.parse(account.last_synced_at) - 2 * 86400000)
      : Date.parse(`${account.sync_from}T00:00:00+08:00`);
    const endTime = Date.now();
    if (!Number.isFinite(startTime) || startTime > endTime) {
      return jsonResponse({ error: "The import start date must not be in the future" }, 400);
    }

    let fills: HyperliquidFill[];
    try {
      fills = await fetchAccountFills(account.wallet_address, startTime, endTime);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return jsonResponse({ error: `Could not sync wallet ${account.wallet_address}: ${message}` }, 502);
    }
    const uniqueFills = new Map<string, HyperliquidFill>();
    for (const fill of fills) {
      if (!Number.isFinite(fill.time) || !fill.hash || fill.tid === undefined || !fill.coin) {
        throw new Error("Hyperliquid returned a fill with missing identifying fields");
      }
      if (!Number.isFinite(Number(fill.closedPnl)) || !Number.isFinite(Number(fill.fee))) {
        throw new Error("Hyperliquid returned a fill with invalid PnL or fee values");
      }
      uniqueFills.set(`${fill.hash}:${fill.tid}`, fill);
    }

    const rows = [...uniqueFills.entries()].map(([tradeId, fill]) => ({
      user_id: account.user_id,
      wallet_address: account.wallet_address.toLowerCase(),
      trade_id: tradeId,
      trade_time: new Date(fill.time).toISOString(),
      trade_date: new Date(fill.time + TAIPEI_OFFSET_MS).toISOString().slice(0, 10),
      coin: fill.coin,
      closed_pnl: Number(fill.closedPnl),
      fee: Number(fill.fee)
    }));

    for (let offset = 0; offset < rows.length; offset += 500) {
      const { error } = await admin.from("hyperliquid_trades")
        .upsert(rows.slice(offset, offset + 500), { onConflict: "user_id,trade_id" });
      if (error) return jsonResponse({ error: `Could not save fills: ${error.message}` }, 500);
    }
    fillsUpserted += rows.length;

    const { error: updateError } = await admin.from("hyperliquid_accounts")
      .update({ last_synced_at: new Date(endTime).toISOString() })
      .eq("user_id", account.user_id);
    if (updateError) return jsonResponse({ error: `Could not save sync status: ${updateError.message}` }, 500);
  }

  return jsonResponse({ accountsSynced: accounts.length, fillsUpserted });
});
