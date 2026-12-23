alter table public.hyperliquid_trades
  add column if not exists wallet_address text;

update public.hyperliquid_accounts
set last_synced_at = null;
