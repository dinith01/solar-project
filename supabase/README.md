# Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run `schema.sql` (creates tables, RLS
   policies, and enables Realtime on `readings`, `relay_status`,
   `relay_commands`).
3. Before running `seed.sql`, generate a device token per node:
   ```bash
   openssl rand -hex 16
   ```
   Replace the four `CHANGE_ME_*_TOKEN` placeholders in `seed.sql` with
   these values, then run `seed.sql` in the SQL editor.
4. Copy the same token values into `.env.local` as
   `DEVICE_TOKEN_GEN_01`, `DEVICE_TOKEN_HOUSE_01`, `DEVICE_TOKEN_HOUSE_02`,
   `DEVICE_TOKEN_HOUSE_03` — they're used by `scripts/simulate-esp32.ts`
   and (later) real ESP32 firmware.
5. In **Project Settings → API**, copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server-only, never
     expose to the browser)
6. In **Authentication → Providers**, ensure Email/Password is enabled.
7. Sign up two test users via the app's login page (one will become the
   admin, the other stays a viewer — the default role on signup is
   `viewer`).
8. Promote the admin user:
   ```sql
   update public.profiles set role = 'admin' where email = 'your-admin@example.com';
   ```

## Re-running the schema

`schema.sql` is idempotent (uses `if not exists`, `drop policy if exists`,
and exception-guarded `do` blocks for enums/realtime publication), so it's
safe to re-run after pulling changes.

## Test project

For the automated test suite (see `tests/`), create a **second** free
Supabase project, run the same `schema.sql` + `seed.sql` against it, sign
up a viewer and an admin test user (promote the admin via the SQL above),
then copy `.env.test.example` to `.env.test` and fill in:

- The test project's URL/anon/service-role keys and device tokens.
- `TEST_VIEWER_EMAIL`/`TEST_VIEWER_PASSWORD` and
  `TEST_ADMIN_EMAIL`/`TEST_ADMIN_PASSWORD` for the two users above.

Without `.env.test`, `npm test` and `npm run test:e2e` skip the
integration/RLS/e2e suites (they can't be faked without a real backend) but
still run cleanly.
