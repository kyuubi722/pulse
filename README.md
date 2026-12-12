# Pulse

**Where is it alive tonight?** Pulse is a map-first nightlife app for Romania (demo city: Bucharest). It shows every venue open tonight on one map, who is playing and when, who is on stage right now, and how busy each place is.

The crowd level (Quiet, Warming, Busy, Packed) comes from three sources, and the app always says which one: **Venue says** (the organizer), **Guests say** (people at the venue, location-checked) and **People going** (I'm going taps). Pulse never scans tickets or counts a door; it only shows what organizers and guests give it.

- **Fans** find the night, follow artists, connect Spotify and get alerts when their artists are added to a lineup or go on stage.
- **Organizers** claim their venue, build events and lineups, run the night live (who is on stage, the venue's crowd level) and see a dashboard.
- **Business idea:** free for fans; venues and artists pay to reach fans who follow their artists or match by Spotify taste, instead of paying social ads to *maybe* reach the right crowd. Promotion is always labelled and never changes the crowd level.

Built in 24 hours by a team of five with AI coding agents. It is a mobile-first web app (installable on the iPhone home screen) and runs locally with demo data; there is no deploy yet.

More: [APP.md](APP.md) (the app in one page), [RULES.md](RULES.md) (team rules and file ownership), task plans [dev1](dev1.md) [dev2](dev2.md) [dev3](dev3.md) [dev4](dev4.md) [dev5](dev5.md) [devArt](devArt.md), design in `assets/design/`.

## Stack

Next.js (React, TypeScript), Supabase (Postgres and Realtime, run locally in Docker), MapLibre with OpenFreeMap tiles, `web-push`, Spotify login (PKCE). Server functions live in `server/` and are called by thin route handlers in `app/api/`. A separate Node worker (`worker/`) sends the alerts.

## Run

Needs Node 20+ and Docker.

```
npm install
cp .env.example .env.local
npm run db:start          # then copy the keys from: npx supabase status -o env
npx tsx seed/reset.ts     # loads the Bucharest demo data
npm run dev               # http://127.0.0.1:3000 (use 127.0.0.1, not localhost)
npm run worker            # alerts, in a second terminal
npm run typecheck && npm test
```

Open it in a phone-sized window. The "Viewing as" pill in the header switches between fan, organizer and reviewer; `/demo` has the demo clock and Reset.

## Layout

```
app/        pages (fan, organizer, claim, admin, demo) and API route handlers
components/ UI, one folder per area (map, artist, org, shell, ui)
styles/     tokens.css: colours, type, spacing
lib/        types, crowd level logic (lib/heat), time, auth, config
server/     server functions
worker/     alert loop
seed/       demo data and scripts
supabase/   migrations
public/     icons and demo venue photos (credits in public/venues/CREDITS.md)
```
