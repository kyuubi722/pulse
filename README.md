# Pulse

Map-first nightlife app for Romania: which parties are alive right now, who is on stage, and how full each place is, with a crowd level from the venue's own status, guest reports and people going. It is the single source of truth for what is on; it never touches a club's door. Built for a 24-hour hackathon; runs locally, no deploy.

- Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4
- Start here: [APP.md](APP.md) (the app in one page), then [RULES.md](RULES.md) (team rules and file ownership)
- Per-developer plans: [dev1.md](dev1.md) [dev2.md](dev2.md) [dev3.md](dev3.md) [dev4.md](dev4.md) [dev5.md](dev5.md)
- Design (HTML): `assets/design/`

## Stack

Next.js (React, TypeScript) mobile-first PWA, Supabase local (Postgres and Realtime), MapLibre, `web-push`. Server functions live in `server/` and are called by thin route handlers in `app/api/`. A separate Node worker (`worker/`) runs notifications.

## Run

```
npm install
cp .env.example .env.local
npm run db:start      # needs Docker; then: npx supabase status -o env
npm run dev           # http://127.0.0.1:3000 (use 127.0.0.1, not localhost)
npm run worker
npm run typecheck && npm test
```

## Layout

```
app/        pages and API route handlers
components/ UI, one folder per stream
lib/        types (frozen), heat, time, auth, config
server/     server functions (stubs return fixture data until their owner fills them)
worker/     notifier loop
seed/       demo data
supabase/   migrations
assets/design/  designers' HTML
```
