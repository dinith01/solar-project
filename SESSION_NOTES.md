# Session Notes — Solar Grid Monitor

Summary of decisions and current state, for picking up later (including
ESP32 firmware work).

## Project Goal

University project: real-time dashboard for a small solar power grid —
1 solar generation source + 3 demand "houses". Each node has an ESP32
sending Voltage/Current/Power readings. Admins can remotely cut off /
reconnect each node's relay. Must run at **$0 hosting cost**.

## Key Decisions

- **Hosting**: Vercel (free tier) for Next.js. No persistent connections,
  so no raw WebSockets/MQTT to the backend.
- **Realtime**: Supabase Realtime (Postgres `postgres_changes`
  subscriptions), not custom sockets.
- **Database/Auth**: Supabase Postgres + Auth (email/password) + Realtime
  + Row Level Security.
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS +
  Recharts (charts) + Framer Motion (animations).
- **Roles**: `viewer` (read-only, default on signup) and `admin` (can
  cutoff/reconnect). Admin promoted manually via SQL.
- **Persistence**: every reading is durably stored in the `readings`
  table — Realtime is just a live notification layer on top, not the
  system of record. Relay desired/actual state also persisted
  (`relay_commands` / `relay_status`), surviving restarts.
- **Testing**: Vitest (API route + RLS integration tests) + Playwright
  (e2e dashboard tests). Both skip gracefully if no test Supabase project
  is configured (`.env.test`), so `npm test`/`npm run test:e2e` always
  run cleanly.
- **ESP32 firmware**: deliberately deferred. `scripts/simulate-esp32.ts`
  stands in for real devices and documents the exact HTTP contract
  firmware will need to follow. **Generate firmware only when explicitly
  asked.**
- **Git**: repo initialized locally, commits made incrementally. The
  assistant does **not** run `git push` or any `gh` commands — the user
  pushes to GitHub themselves.

## Architecture

```
ESP32 (Generation + House 1/2/3)
   │  HTTPS POST (device token)
   ▼
Next.js API routes (Vercel) ──► Supabase Postgres (service role for ingest)
   │                                    │
   │ Supabase JS (anon key + RLS)      │ Postgres Changes (Realtime)
   ▼                                    ▼
Next.js Dashboard ◄──────────── Realtime subscription
   - viewer: read-only
   - admin: cutoff/reconnect
```

Two flows:
- **Telemetry (uplink)**: ESP32 → `POST /api/ingest` → `readings` table →
  Realtime → dashboard cards/chart.
- **Control (downlink)**: Admin → `relay_commands` table → ESP32 polls
  `GET /api/relay/[nodeId]` (desired state) → does the cutoff/reconnect →
  `PATCH /api/relay/[nodeId]` (actual state) → `relay_status` → Realtime →
  dashboard badge updates.

## Database Schema (`supabase/schema.sql`)

- `nodes` — `id`, `name`, `type` (`generation`/`house`), `has_relay`,
  `device_token`. Seeded with `gen-01`, `house-01`, `house-02`,
  `house-03`.
- `readings` — `node_id`, `voltage`, `current`, `power`, `recorded_at`.
  Indexed on `(node_id, recorded_at desc)`.
- `relay_commands` — `node_id` (pk), `desired_state`
  (`connected`/`cutoff`), `updated_at`, `updated_by`.
- `relay_status` — `node_id` (pk), `actual_state`, `last_reported_at`.
- `profiles` — `id` (= `auth.users.id`), `email`, `role`
  (`viewer`/`admin`). Auto-created as `viewer` via `handle_new_user`
  trigger on signup.

RLS: authenticated users can `select` everything; only `admin` profiles
can `update` `relay_commands`; no client `insert` on `readings` /
`relay_status` (service-role only). Realtime enabled on `readings`,
`relay_status`, `relay_commands`.

## API Contract

- **`POST /api/ingest`** — `Authorization: Bearer <device_token>`. Body:
  `{ node_id, voltage, current, power, recorded_at? }`. → `{ ok: true, id }`
  (400/401/404 on bad input/token/unknown node).
- **`GET /api/relay/[nodeId]`** — device-token auth. Returns
  `{ node_id, desired_state }`.
- **`PATCH /api/relay/[nodeId]`** — device-token auth. Body:
  `{ actual_state }`. Upserts `relay_status`.
- **`POST /api/relay/[nodeId]`** — admin session (cookie auth). Body:
  `{ desired_state }`. 403 if not admin; updates `relay_commands`.

Reference implementation of the device side of this contract:
`scripts/simulate-esp32.ts`.

## What's Implemented So Far

- Full Next.js scaffold (TS, Tailwind, ESLint, App Router).
- `supabase/schema.sql`, `supabase/seed.sql`, `supabase/README.md`.
- Supabase clients: browser, SSR (cookie), admin (service role).
- `middleware.ts` — session refresh + auth redirects.
- `app/login/page.tsx` — sign-in/sign-up.
- `app/api/ingest`, `app/api/relay/[nodeId]`, `app/api/simulate` (dev-only).
- `app/dashboard/*` — layout, page, loading skeleton.
- Components: `DashboardShell`, `StatusBadge`, `RelayToggle`,
  `HouseCard` (shared for generation + houses), `TotalDemandSummary`,
  `PowerChart`.
- `lib/hooks/useRealtimeGrid.ts` — Realtime subscriptions + chart state.
- `scripts/simulate-esp32.ts` — fake telemetry + relay polling.
- Test suite: `tests/api/*`, `tests/rls/*`, `tests/e2e/*`,
  `vitest.config.ts`, `playwright.config.ts`, `.env.test.example`.
- `README.md` — project overview, setup, testing, deployment.

Verified: `tsc --noEmit`, `eslint`, `npm run build`, and `vitest run` all
pass (tests skip cleanly without `.env.test`).

Commits so far:
1. `168c01e` — scaffold (Next.js, Tailwind, Supabase, Recharts, Framer
   Motion, test deps)
2. `8b088af` — Supabase schema/auth, ingest+relay API routes, realtime
   dashboard UI
3. `c69292b` — automated test suite, simulator, project docs

## Outstanding / Next Steps

- User to create a Supabase project, run `supabase/schema.sql` +
  `supabase/seed.sql`, and fill in `.env.local`.
- User to run `npm run dev` + `npm run simulate` to verify live data flow.
- (Optional) set up a second Supabase project + `.env.test` to enable the
  full integration/RLS/e2e test suites.
- User pushes the repo to GitHub themselves.
- **ESP32 firmware** — to be generated later, on request, based on the
  API contract above and `scripts/simulate-esp32.ts`.
