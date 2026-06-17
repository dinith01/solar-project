# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project Overview

Solar Grid Monitor: a real-time dashboard for a small solar power grid — one
solar generation node and three demand "houses" (`gen-01`, `house-01`,
`house-02`, `house-03`), each with an ESP32 reporting voltage/current/power
and a remotely controllable cutoff relay. Built for $0 hosting: Next.js
(App Router) on Vercel + Supabase (Postgres, Auth, Realtime).

See [SESSION_NOTES.md](SESSION_NOTES.md) for the full history of design
decisions and rationale, and [README.md](README.md) for setup instructions.

## Commands

```bash
npm run dev        # start dev server (localhost:3000)
npm run build      # production build
npm run lint       # ESLint
npx tsc --noEmit   # type-check

npm test           # Vitest — run all (vitest run)
npx vitest run tests/api/ingest.test.ts   # run a single test file
npm run test:watch # Vitest watch mode
npm run test:e2e   # Playwright e2e (starts dev server automatically)

npm run simulate   # ESP32 simulator — posts fake readings + polls relay state
```

Integration tests (`tests/api`, `tests/rls`) and e2e tests (`tests/e2e`)
require a configured `.env.test` (see `.env.test.example` and
`supabase/README.md`); without it they `describe.skipIf(...)` and the run
still passes cleanly.

## Architecture

Two data flows, both backed by Supabase Postgres as the system of record —
Realtime is a notification layer on top, not a separate store:

- **Telemetry (uplink)**: ESP32 (or `scripts/simulate-esp32.ts`) →
  `POST /api/ingest` (device-token auth) → `readings` table → Supabase
  Realtime `postgres_changes` → dashboard cards/chart via
  `lib/hooks/useRealtimeGrid.ts`.
- **Control (downlink)**: Admin sets desired state via
  `POST /api/relay/[nodeId]` (session auth, role-checked) →
  `relay_commands` table → ESP32 polls `GET /api/relay/[nodeId]` (device
  token) for `desired_state`, performs the cutoff/reconnect, then reports
  back via `PATCH /api/relay/[nodeId]` → `relay_status` table → Realtime →
  dashboard badge.

### Auth & Supabase clients (`lib/supabase/`)

Three distinct clients exist for a reason — don't mix them up:

- `client.ts` — browser client (anon key), used in client components.
- `server.ts` — SSR client using `@supabase/ssr` + `next/headers` cookies,
  respects RLS as the logged-in user. Used in server components/route
  handlers that act on behalf of the current user (e.g. admin POST to
  `/api/relay/[nodeId]`).
- `admin.ts` — service-role client, imports `"server-only"`. Used only by
  device-facing endpoints (`/api/ingest`, GET/PATCH of `/api/relay/[nodeId]`)
  that authenticate via device token rather than a user session.

`middleware.ts` (via `lib/supabase/middleware.ts`) refreshes the auth
session and redirects unauthenticated users away from `/dashboard` and
authenticated users away from `/login`.

`lib/auth/getSession.ts` returns `{ user, role }` by joining `profiles`
(`role` is `viewer` or `admin`; new signups default to `viewer` via the
`handle_new_user` Postgres trigger — promote to admin manually via SQL,
see `supabase/seed.sql`/`supabase/README.md`).

### Database (`supabase/schema.sql`, `supabase/seed.sql`)

Tables: `nodes`, `readings`, `relay_commands`, `relay_status`, `profiles`.
RLS: any authenticated user can `select` everything; only `admin` profiles
can `update` `relay_commands`; there are **no client insert policies** on
`readings`/`relay_status` — only the service-role (`admin.ts`) client can
write those, which is why the device-facing routes must use it. Realtime is
enabled on `readings`, `relay_status`, `relay_commands`.

`schema.sql` is idempotent and safe to re-run.

### Types (`types/`)

`types/domain.ts` and `types/database.ts` use `type` aliases, not
`interface` — Supabase's generic table types require
`Row/Insert/Update extends Record<string, unknown>`, which `interface`
declarations fail to satisfy (TS treats them as not assignable, producing
spurious `never` errors). Keep new domain/table types as `type` aliases.

### Dashboard UI (`app/dashboard/`, `components/`)

`app/dashboard/layout.tsx` and `page.tsx` are server components that fetch
session/role, nodes, and recent readings/relay state, then hand off to
`DashboardClient`, which uses `lib/hooks/useRealtimeGrid.ts` for live
updates (subscribes to `postgres_changes` on `readings` INSERT and
`relay_status`/`relay_commands` UPDATE). Chart data is capped at
`CHART_MAX_POINTS` (in `lib/utils/constants.ts`). `RelayToggle` is the only
component that's role-gated client-side (admins get a confirm dialog +
POST to `/api/relay/[nodeId]`); the API route re-checks the role
server-side regardless.

### ESP32 firmware

Not yet written — deferred until explicitly requested. `scripts/simulate-esp32.ts`
is the authoritative reference implementation of the device-side HTTP
contract (auth headers, endpoints, payload shapes) that real firmware must
match.
