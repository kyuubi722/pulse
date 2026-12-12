# dev1: Data, discovery list and crowd level

Branch: `dev1/code`. Read `RULES.md` first. Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

Five developers. Your tasks are linear: do them in order. Nothing below waits on another dev; where you touch another stream you use its stub.

Scope: Pulse is the single source of truth for what is on tonight for young adults (lineups, now playing, ticket info, follows, alerts). We never scan, validate or enforce anything at a club. The crowd level is a buzz indicator from "Venue says", "Guests say" and "People going", always labelled with its source.

> **Design:** screens are in `assets/design/`; see its `README.md` for which belong to you. Skip anything out of scope listed there. If a screen you need was not designed, build it from the closest existing screens and shared components as that README describes; do not wait for designers.

## You own

`supabase/`, `seed/`, `lib/heat/`, `lib/supabase.ts`, `server/map.ts`, `server/discover.ts`, `server/reports.ts`, `server/artists.ts`, `lib/names.ts`, `app/api/map-venues/`, `app/api/discover/`, `app/api/reports/`, `app/api/artists/`.

## Stubs you rely on

None. You unblock others by keeping `seed/` valid and the schema applying cleanly. The content you seed is what the demo shows, so quality matters.

## Tasks

1. **Local database (hour 0 to 2).** `npm run db:start`, then `npx supabase status -o env` into `.env.local`; confirm `supabase/migrations/0001_init.sql` applies with `npm run db:reset`. Post the env values (default local keys) in the team chat.
   Done when: `npm run db:reset` succeeds and Studio shows all tables.
2. **Seed content (hour 2 to 6).** Replace the placeholders in `seed/`: 15 to 25 real Bucharest venues, chosen by hand by the team. Write only facts (name, address, coordinates) and do not copy descriptions or photos from listing sites or from Google Maps; no scraping, 30 to 50 artists with genre tags and `ro_urban` where it applies, real `spotify_id`s for artists the demo account listens to, and about 30 events over the next 7 days with sets, entry (free or ticketed), minimum age, buy link and description. Dates are written relative to `now()` by `seed/load.ts` (`npx tsx seed/load.ts`). Do not change field names.
   Done when: after `db:reset` and the loader the tables hold the seed and the JSON still matches `lib/types.ts`.
3. **Heat tests (hour 6 to 7).** `lib/heat/index.ts` and its tests are written; run `npm test`, fix anything failing, add boundary cases you find missing.
   Done when: `npm test` is green.
4. **Discovery list (hour 7 to 10).** Replace the body of `server/discover.ts` `listEvents`: filter by date (default tonight from `now()`), genre tag, free or ticketed, maximum minimum age and a text query over venue and artist names; sort by start time; fill `level`, `source` and `goingCount` with `venueSignal`; when a user id is passed, fill `tasteMatches` with the names of artists from that user's `taste` rows who play in the event.
   Done when: `/api/discover?entry=free&q=...` returns the right rows and a test covers each filter.
5. **Artist search (hour 10 to 11).** `lib/names.ts` (`normalizeName`, `distance`) and its tests are written; make `server/artists.ts` real: `searchArtists(q)` matches the normalized name (so "candy boy" finds "CandyBoy") and allows one typo for names of 5 or more characters, verified artists first; `createPendingArtist(name)` inserts a pending artist with its `name_key`. Seed `name_key` from `normalizeName`.
   Done when: a test shows "candy boy", "candy-boy" and "candyboi" all return CandyBoy, and a new name creates a pending row.
6. **Map query (hour 11 to 13).** Add `supabase/migrations/0002_signals.sql` (a view or function for going counts, latest venue status and recent reports per event). Replace `server/map.ts` `getMapVenues()`: venues with an open event tonight, `nowPlaying` and `upNext` from `sets`, `level`, `source`, `lowConfidence`, `goingCount`, and `notEnoughData` from `venueSignal`. Keep the return type.
   Done when: `/api/map-venues` returns live values from seeded rows.
7. **Guest reports (hour 13 to 15).** `server/reports.ts` `submitReport`: reject outside a 150 m geofence (haversine; skipped in `DEMO_MODE`), reject a second report from the same user at the same venue within 30 minutes (`too_soon`), reject when the venue has no open event (`no_event`), otherwise insert into `reports`. Store no coordinates.
   Done when: three scripted calls give ok, `too_soon` and `outside_venue`.
8. **Scripted signals (hour 15 to 17).** `seed/signals.ts` generates going taps, reports and a venue status for venues other than the hero venue so the map is alive; the hero venue starts quiet. Everything uses `now()`.
   Done when: loading the seed gives a spread of levels and all three source labels on the map.
9. **Reset script (hour 17 to 19).** `seed/reset.ts`: `db:reset` plus the loader gives a clean demo state in under 30 seconds. Tell dev5 the command.
   Done when: running it twice gives identical state.
10. **Realtime check (hour 19 to 24).** Confirm Realtime publishes `going`, `reports`, `venue_status`, `sets`, `notifications` to a browser client (`seed/realtime-check.ts`). Run the demo script on `main` and fix data issues in your own files only.

## Follow-up tasks (after the 10 above; all inside your own files)

Tasks 1 to 10 are done and merged. Finish 11 to 15 in order; none of them needs anyone else, so do not wait for a reply. When all are done, report on the "done when" lines and stop. Do not touch anyone else's files or tasks; if you see a problem in their area, tell the team lead and let the owner fix it.

Added after the first merge to `main`. Same rules: in order, test before you push, touch only what you own.

11. **Reject bad input cleanly.** A report with an unknown level (for example `"crazy"`) returns a 500. Make `submitReport` and its route return `{ ok: false, reason: "invalid_level" }` (`invalid_level` is already in `ReportResult` on `main`; rebase to get it). Do the same for `/api/discover` with a bad `date` or a non-numeric `maxMinAge`, and for `/api/artists/search` with a missing `q`. Add a test for each.
    Done when: none of these routes ever returns a 500 for a bad query or body.
12. **Check the map data.** Run `npm run dev` and call `/api/map-venues` (and open the map screen too if dev2's is already on `main`), and confirm the order, the `lowConfidence` venue from your signals script and the "Not enough data yet" venue show up as planned. Fix anything wrong in `server/map.ts` or `seed/signals.ts`.
    Done when: you can name which venue shows each of the four states: packed, venue-only, low confidence, no data.
13. **Named demo scenarios.** `seed/scenarios.ts` with two or three named scenarios (for example `quiet-early`, `peak-midnight`) that set `DEMO_CLOCK` and the signals, run as `npx tsx seed/scenarios.ts peak-midnight`. Tell dev5 the names for the demo controls page.
    Done when: each scenario loads in under 10 seconds and gives a different map.
14. **Spotify demo data (no waiting on anyone).** The import matches by `spotify_id` first, then by `normalizeName`, so it works on names alone. Now: write `seed/spotify_top_artists.json` with 6 to 10 artists that are tagged `ro_urban` in `seed/artists.json` and play in tonight's lineups (use their real names; `id` can be `spotify-<normalized name>`). If the team later sends the demo account's real artists or Spotify links, replace the entries and fill `spotify_id` in `seed/artists.json`; that is an upgrade, not a blocker.
    Done when: `/api/profile` for the demo user lists at least 3 matched artists and `/api/discover` shows at least one `tasteMatches`.
15. **Source the artist tags.** Check the tags of the 20 or so artists used in the demo lineups against Spotify or Wikipedia. Add a `Source` column to `seed/REVIEW.md` with a link for each, and fix wrong tags.
    Done when: every demo artist has a tag and a link.

## Follow-up tasks, round 2 (after the full-app check on main; all inside your own files)

Found when all five streams ran together on `main`. Do them in order, without waiting for anyone. Rebase first (`git fetch && git rebase origin/main`). Touch only your own files; if a problem is in someone else's area, tell the team lead. Test before every push. When done, report on the "done when" lines and stop.

16. **One browser database client.** `browserDb()` in `lib/supabase.ts` creates a new client on every call, so the map and inbox log "Multiple GoTrueClient instances". Create the client once and return the same one.
    Done when: opening `/map` and `/inbox` logs no GoTrueClient warning, and realtime updates still arrive (run `seed/realtime-check.ts`).
17. **Sets with alerts must be deletable.** `notifications.set_id` references `sets(id)` with no `on delete` rule, so when an organizer removes an artist from a lineup after alerts went out, dev4's lineup save fails. Add `supabase/migrations/0003_notifications_cascade.sql` that recreates `notifications_set_id_fkey` with `on delete cascade`. Apply it with `npx supabase migration up` (not `db reset`, which wipes the shared database dev2 is using).
    Done when: deleting a set that has a notification works and removes its notifications, and a test or a short SQL check proves it.

## Redesign

You own no screens, so you have no redesign tasks. Do not edit any frontend file during the redesign. If a redesigned screen shows wrong or odd demo data (names, times, genres, levels), fix it in `seed/` and tell the lead before you run any reset, because a reset changes what everyone's screens show.

## Merge points

Hour 8: schema, seed, tests on `main`. Hour 16: discovery, map query, reports real. Hour 22: signals script and reset.
