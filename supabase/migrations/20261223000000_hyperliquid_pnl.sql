create table public.hyperliquid_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wallet_address text not null check (wallet_address ~ '^0x[a-fA-F0-9]{40}$'),
  sync_from date not null default date '2023-01-01',
  last_synced_at timestamptz
);

alter table public.hyperliquid_accounts enable row level security;

create policy "Users can read their Hyperliquid account"
  on public.hyperliquid_accounts for select
  to authenticated using (auth.uid() = user_id);

create policy "Users can create their Hyperliquid account"
  on public.hyperliquid_accounts for insert
  to authenticated with check (auth.uid() = user_id);

create policy "Users can update their Hyperliquid account"
  on public.hyperliquid_accounts for update
  to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table public.hyperliquid_trades (
  user_id uuid not null references auth.users (id) on delete cascade,
  trade_id text not null,
  trade_time timestamptz not null,
  trade_date date not null,
  coin text not null,
  closed_pnl numeric(30, 12) not null default 0,
  fee numeric(30, 12) not null default 0,
  primary key (user_id, trade_id)
);

create index hyperliquid_trades_user_date_idx
  on public.hyperliquid_trades (user_id, trade_date);

alter table public.hyperliquid_trades enable row level security;

create policy "Users can read their Hyperliquid trades"
  on public.hyperliquid_trades for select
  to authenticated using (auth.uid() = user_id);
