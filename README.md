# Solar Grid Monitor

A real-time monitoring and control dashboard for a small campus solar power
grid: one solar generation source and three demand "houses", each with an
ESP32 reporting voltage/current/power and a remotely controllable cutoff
relay.

Built for $0 hosting: Next.js (App Router) on Vercel + Supabase
(Postgres, Auth, Realtime).

## Stack

- **Frontend**: Next.js, TypeScript, Tailwind CSS, Recharts, Framer Motion
- **Backend**: Next.js API routes (`/api/ingest`, `/api/relay/[nodeId]`)
- **Database/Auth/Realtime**: Supabase
- **Roles**: `viewer` (read-only) and `admin` (cutoff/reconnect)

## Getting Started

1. Set up Supabase — see [`supabase/README.md`](supabase/README.md). Fill in
   `.env.local` (copy from `.env.example`).
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
3. While developing (before real ESP32s are connected), run the simulator
   to generate live readings:
   ```bash
   npm run simulate
   ```

## API Contract (for future ESP32 firmware)

See [`scripts/simulate-esp32.ts`](scripts/simulate-esp32.ts) for a working
reference implementation of:

- `POST /api/ingest` — push a `{voltage, current, power}` reading
- `GET /api/relay/[nodeId]` — poll the desired relay state
- `PATCH /api/relay/[nodeId]` — report the actual relay state

All device-facing requests use `Authorization: Bearer <device_token>`,
matching `nodes.device_token` in `supabase/seed.sql`.

## Testing

```bash
npm run lint       # ESLint
npm test           # Vitest — API route + RLS tests (skip without .env.test)
npm run test:e2e   # Playwright — dashboard e2e (skip without .env.test creds)
```

See [`supabase/README.md`](supabase/README.md) for setting up a separate
test Supabase project and `.env.test`.

## Deployment

Deploy to [Vercel](https://vercel.com) (free tier). Set the same
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` env vars in the Vercel project settings. Leave
`/api/simulate` disabled in production (it already no-ops when
`NODE_ENV=production`).
