const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const taipeiToday = new Date(Date.now() + TAIPEI_OFFSET_MS);
let pnlCalendarMonth = new Date(Date.UTC(taipeiToday.getUTCFullYear(), taipeiToday.getUTCMonth(), 1));

const hlAccountForm = document.getElementById("hl-account-form");
const hlWalletInput = document.getElementById("hl-wallet");
const hlSyncFromInput = document.getElementById("hl-sync-from");
const hlSyncStatus = document.getElementById("hl-sync-status");
const pnlMonthLabel = document.getElementById("pnl-month-label");
const pnlMonthSummary = document.getElementById("pnl-month-summary");
const pnlCalendar = document.getElementById("pnl-calendar");
const pnlWeekdays = document.getElementById("pnl-weekdays");

const formatPnlDate = (date) => date.toISOString().slice(0, 10);
const pnlCurrency = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function setPnlStatus(message, isError = false) {
  if (!hlSyncStatus) return;
  hlSyncStatus.textContent = message;
  hlSyncStatus.classList.toggle("expense", isError);
}

function renderPnlCalendar(rows) {
  const year = pnlCalendarMonth.getUTCFullYear();
  const month = pnlCalendarMonth.getUTCMonth();
  const monthStart = new Date(Date.UTC(year, month, 1));
  const nextMonth = new Date(Date.UTC(year, month + 1, 1));
  const monthKey = formatPnlDate(monthStart).slice(0, 7);
  const dailyPnl = new Map();
  const tradeDates = new Set();

  for (const row of rows) {
    const day = String(row.trade_date);
    const closedPnl = Number(row.closed_pnl || 0);
    dailyPnl.set(day, Number(((dailyPnl.get(day) || 0) + closedPnl).toFixed(2)));
    tradeDates.add(day);
  }

  const monthlyTotal = Number([...dailyPnl.values()]
    .reduce((sum, value) => Number((sum + value).toFixed(2)), 0).toFixed(2));
  const winningDays = [...dailyPnl.values()].filter((value) => value > 0).length;
  const tradeDays = tradeDates.size;
  const winRate = tradeDays ? Math.round((winningDays / tradeDays) * 100) : 0;
  const grossProfitableDays = [...dailyPnl.values()]
    .filter((value) => value > 0)
    .reduce((sum, value) => Number((sum + value).toFixed(2)), 0);
  const grossLosingDays = [...dailyPnl.values()]
    .filter((value) => value < 0)
    .reduce((sum, value) => Number((sum + Math.abs(value)).toFixed(2)), 0);
  const profitFactor = grossLosingDays
    ? (grossProfitableDays / grossLosingDays).toFixed(2)
    : grossProfitableDays ? "∞" : "—";
  const locale = currentLang === "zh" ? "zh-TW" : "en";

  if (pnlMonthLabel) {
    pnlMonthLabel.textContent = new Intl.DateTimeFormat(locale, {
      year: "numeric", month: "long", timeZone: "UTC"
    }).format(monthStart);
  }

  const summary = [
    [t("pnlMonthTotal"), `${monthlyTotal >= 0 ? "+" : ""}${pnlCurrency.format(monthlyTotal)}`],
    [t("pnlTradeDays"), String(tradeDays)],
    [t("pnlWinRate"), `${winRate}% (${winningDays}/${tradeDays})`],
    [t("pnlProfitFactor"), profitFactor, t("pnlProfitFactorDefinition")]
  ];
  if (pnlMonthSummary) {
    pnlMonthSummary.innerHTML = summary.map(([label, value, definition]) => {
      const title = definition ? ` title="${escapeHtml(definition)}"` : "";
      return `<span${title}>${escapeHtml(label)}:<strong>${escapeHtml(value)}</strong></span>`;
    }).join("");
  }

  if (pnlWeekdays) {
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(Date.UTC(2023, 0, 1 + index));
      return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(day);
    });
    pnlWeekdays.innerHTML = weekdays.map((day) => `<div>${escapeHtml(day)}</div>`).join("");
  }

  if (pnlCalendar) {
    const cells = [];
    for (let index = 0; index < monthStart.getUTCDay(); index++) {
      cells.push('<div class="pnl-day empty" aria-hidden="true"></div>');
    }
    const daysInMonth = Math.round((nextMonth - monthStart) / 86400000);
    for (let dayOfMonth = 1; dayOfMonth <= daysInMonth; dayOfMonth++) {
      const dateKey = `${monthKey}-${String(dayOfMonth).padStart(2, "0")}`;
      const hasData = dailyPnl.has(dateKey);
      const amount = dailyPnl.get(dateKey) || 0;
      const pnlClass = hasData ? (amount >= 0 ? "has-profit" : "has-loss") : "";
      cells.push(`<div class="pnl-day ${pnlClass}">
        <span>${dayOfMonth}</span>
        ${hasData ? `<span class="pnl-day-value">${amount >= 0 ? "+" : ""}${pnlCurrency.format(amount)}</span>` : ""}
      </div>`);
    }
    pnlCalendar.innerHTML = cells.join("");
  }
}

async function loadPnlCalendar() {
  if (!currentUserId) return;
  const { data: account, error: accountError } = await db
    .from("hyperliquid_accounts")
    .select("wallet_address, sync_from, last_synced_at")
    .eq("user_id", currentUserId)
    .maybeSingle();

  if (accountError) {
    const detail = accountError.message || "";
    if (/permission denied|row level security/i.test(detail)) {
      setPnlStatus(t("hlSetupRlsRequired"), true);
    } else {
      setPnlStatus(detail, true);
    }
    return;
  }

  if (hlWalletInput) hlWalletInput.value = account?.wallet_address || "";
  if (hlSyncFromInput) hlSyncFromInput.value = account?.sync_from || "2023-01-01";
  if (!account) setPnlStatus(t("hlNotConfigured"));
  else setPnlStatus(account.last_synced_at
    ? `${t("hlLastSynced")}${new Date(account.last_synced_at).toLocaleString()}`
    : t("hlNeverSynced"));

  const startDate = formatPnlDate(new Date(Date.UTC(
    pnlCalendarMonth.getUTCFullYear(), pnlCalendarMonth.getUTCMonth(), 1
  )));
  const endDate = formatPnlDate(new Date(Date.UTC(
    pnlCalendarMonth.getUTCFullYear(), pnlCalendarMonth.getUTCMonth() + 1, 1
  )));
  const { data: rows, error: tradesError } = await db
    .from("hyperliquid_trades")
    .select("trade_date, closed_pnl")
    .eq("wallet_address", account?.wallet_address || "")
    .gte("trade_date", startDate)
    .lt("trade_date", endDate);

  if (tradesError) {
    setPnlStatus(tradesError.message, true);
    return;
  }
  renderPnlCalendar(rows || []);
}

hlAccountForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const walletAddress = hlWalletInput.value.trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    setPnlStatus(t("hlInvalidWallet"), true);
    return;
  }

  const normalizedAddress = walletAddress.toLowerCase();
  const { data: existing, error: lookupError } = await db.from("hyperliquid_accounts")
    .select("wallet_address, sync_from, last_synced_at")
    .eq("user_id", currentUserId)
    .maybeSingle();
  if (lookupError) {
    setPnlStatus(t("hlSaveFailed") + lookupError.message, true);
    return;
  }

  const shouldRestartSync = !existing ||
    existing.wallet_address.toLowerCase() !== normalizedAddress ||
    existing.sync_from !== hlSyncFromInput.value;
  const { error } = await db.from("hyperliquid_accounts").upsert({
    user_id: currentUserId,
    wallet_address: normalizedAddress,
    sync_from: hlSyncFromInput.value,
    last_synced_at: shouldRestartSync ? null : existing.last_synced_at
  }, { onConflict: "user_id" });

  if (error) {
    setPnlStatus(t("hlSaveFailed") + error.message, true);
    return;
  }
  setPnlStatus(t("hlAccountSaved"));
  await loadPnlCalendar();
});

document.getElementById("btn-hl-sync")?.addEventListener("click", async () => {
  const walletAddress = hlWalletInput?.value.trim() || "";
  if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    setPnlStatus(t("hlInvalidWallet"), true);
    return;
  }
  setPnlStatus(t("hlSyncing"));
  const { data, error } = await db.functions.invoke("sync-hyperliquid-pnl");
  if (error) {
    let detail = error.message || "Unknown error";
    try {
      const response = error.context;
      if (response && typeof response.clone === "function") {
        const payload = await response.clone().json();
        if (payload?.error) detail = payload.error;
      } else if (response && typeof response.text === "function") {
        const text = await response.text();
        if (text) detail = text;
      }
    } catch {}
    setPnlStatus(t("hlSyncFailed") + detail, true);
    return;
  }
  setPnlStatus(t("hlSyncComplete").replace("{count}", String(data?.fillsUpserted ?? 0)));
  await loadPnlCalendar();
});

document.getElementById("btn-pnl-prev")?.addEventListener("click", () => {
  pnlCalendarMonth = new Date(Date.UTC(
    pnlCalendarMonth.getUTCFullYear(), pnlCalendarMonth.getUTCMonth() - 1, 1
  ));
  loadPnlCalendar();
});

document.getElementById("btn-pnl-next")?.addEventListener("click", () => {
  pnlCalendarMonth = new Date(Date.UTC(
    pnlCalendarMonth.getUTCFullYear(), pnlCalendarMonth.getUTCMonth() + 1, 1
  ));
  loadPnlCalendar();
});
