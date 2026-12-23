alter table if exists public.hyperliquid_accounts enable row level security;
alter table if exists public.hyperliquid_trades enable row level security;

drop policy if exists "Users can read their Hyperliquid account"
  on public.hyperliquid_accounts;
create policy "Users can read their Hyperliquid account"
  on public.hyperliquid_accounts for select
  to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can create their Hyperliquid account"
  on public.hyperliquid_accounts;
create policy "Users can create their Hyperliquid account"
  on public.hyperliquid_accounts for insert
  to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update their Hyperliquid account"
  on public.hyperliquid_accounts;
create policy "Users can update their Hyperliquid account"
  on public.hyperliquid_accounts for update
  to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their Hyperliquid trades"
  on public.hyperliquid_trades;
create policy "Users can read their Hyperliquid trades"
  on public.hyperliquid_trades for select
  to authenticated using (auth.uid() = user_id);

grant select, insert, update on public.hyperliquid_accounts to authenticated;
grant select on public.hyperliquid_trades to authenticated;
