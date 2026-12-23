# everlavender

Managing Oneself

## Hyperliquid PnL calendar

The System Trading tab includes a My account view. Enter a public Hyperliquid
wallet address and the earliest date to import. As in the supplied CSV calendar,
the calendar sums `closedPnl` by Taiwan (UTC+8) trade date without subtracting fees.
Monthly profit factor is the sum of positive daily `closedPnl` divided by the
absolute sum of negative daily `closedPnl`. Each fill is stored with its wallet
address so changing wallets never mixes their PnL. Use **Sync now** for the
initial import; later updates can run daily through Supabase. No exchange API
secret or signing key is needed. Hyperliquid does not provide a scheduled CSV
export endpoint, so the sync reads the equivalent public fills API data directly.

### Supabase setup

1. Initialize and link the Supabase CLI if this checkout is not linked yet
   (`supabase init`, then `supabase link --project-ref <project-ref>`).
2. Apply `supabase/migrations/20261223000000_hyperliquid_pnl.sql` with
   `supabase db push` or the SQL editor, then deploy the function with
   `supabase functions deploy sync-hyperliquid-pnl`.
   If the tables already exist but reads or saves show `permission denied`,
   apply `supabase/migrations/20261223130000_hyperliquid_pnl_rls_fix.sql`.
   Apply `supabase/migrations/20261223140000_hyperliquid_wallet_pnl.sql` to
   separate PnL by wallet and trigger a clean re-sync from the selected start date.
   Apply `supabase/migrations/20261223150000_taipei_trade_dates.sql` to convert
   existing stored trade dates to Taiwan time.
3. In the SQL editor, enable `pg_cron` and `pg_net`, then save the project URL
   and service-role key in Vault. Replace the placeholders with your project's
   values; do not commit the service-role key.

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;

   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
   select vault.create_secret('<service-role-key>', 'service_role_key');
   ```

4. Schedule the daily sync for 00:20 UTC:

   ```sql
   select cron.schedule(
     'daily-hyperliquid-pnl-sync',
     '20 0 * * *',
     $$
       select net.http_post(
         url := (
           select decrypted_secret from vault.decrypted_secrets where name = 'project_url'
         ) || '/functions/v1/sync-hyperliquid-pnl',
         headers := jsonb_build_object(
           'Content-Type', 'application/json',
           'Authorization', 'Bearer ' || (
             select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'
           ),
           'apikey', (
             select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'
           )
         ),
         body := '{}'::jsonb
       );
     $$
   );
   ```

The first sync imports fills from the selected start date. Daily runs revisit
the last two days and upsert by fill ID, so retries do not create duplicates.
