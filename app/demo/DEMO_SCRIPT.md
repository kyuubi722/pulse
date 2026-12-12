# Pulse Demo Script (127.0.0.1:3000)

## Before the demo

1. Start local Supabase and load the seed data:
   `npm run db:start && npx tsx seed/reset.ts`
2. Generate Web Push VAPID keys on this laptop and add `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to `.env.local`:
   `npx web-push generate-vapid-keys`
3. Start both the Next.js server and the notifier worker:
   `npm run dev` and `npm run worker`
4. Open `http://127.0.0.1:3000` (not `localhost` — Spotify OAuth requires `127.0.0.1`).
5. For Spotify taste import, set `SPOTIFY_CLIENT_ID` in `.env.local` (if unset, use the demo fallback on `/profile`).
6. Open `http://127.0.0.1:3000/demo` and press **Reset demo** once.

## Walkthrough

1. **Reset & Demo Clock (`dev5`):** Open `http://127.0.0.1:3000/demo`, click **Reset demo**, then set the demo clock to `21:30 (Doors)`.
2. **Map & Tonight (`dev2` + `dev1`):** Open `http://127.0.0.1:3000/map` and `http://127.0.0.1:3000/tonight` to show Bucharest venues and tonight's open events with busy-level pins and source labels.
3. **Spotify Taste & Follows (`dev3`):** Open `http://127.0.0.1:3000/profile`, import Spotify top artists, tap **Follow**, and check `http://127.0.0.1:3000/inbox` for artist alerts.
4. **Organizer Live Controls (`dev4`):** Use the header `RoleSwitcher` to open `/org/v1`, edit the event/lineup, tap **Now on stage**, and set venue status.
5. **Replay Hero Event (`dev5`):** Return to `http://127.0.0.1:3000/demo`, set clock to `23:30 (Peak)`, click **Replay hero event**, and verify the hero pin on `/map` moves from Quiet to Packed.
6. **Venue Claim & Human Review (`dev5`):** Open `http://127.0.0.1:3000/claim`, submit a claim (or new unlisted venue), open `http://127.0.0.1:3000/admin/claims`, approve it, and open the venue's `/org/[venueId]` area + generate a manager invite link.
7. **Night Recap Card (`dev5`):** Open `http://127.0.0.1:3000/api/recap/e1` to show the rendered Satori recap card.
