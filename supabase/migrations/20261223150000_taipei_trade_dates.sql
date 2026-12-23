update public.hyperliquid_trades
set trade_date = (trade_time at time zone 'Asia/Taipei')::date
where trade_date is distinct from (trade_time at time zone 'Asia/Taipei')::date;

update public.hyperliquid_accounts
set last_synced_at = null;
