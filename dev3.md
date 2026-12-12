# dev3: Artists, follows, Spotify, inbox, notifications

Branch: `dev3/code`. Read `RULES.md` first. Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

Five developers. Your tasks are linear: do them in order. Nothing below waits on another dev; where you touch another stream you use its stub.

Scope: Pulse is the single source of truth for what is on tonight for young adults (lineups, now playing, ticket info, follows, alerts). We never scan, validate or enforce anything at a club. The crowd level is a buzz indicator from "Venue says", "Guests say" and "People going", always labelled with its source.

> **Design:** screens are in `assets/design/`; see its `README.md` for which belong to you. Skip anything out of scope listed there. If a screen you need was not designed, build it from the closest existing screens and shared components as that README describes; do not wait for designers.

## You own

`app/(goer)/artist/`, `app/(goer)/inbox/`, `app/(goer)/profile/`, `components/artist/`, `server/follows.ts`, `server/spotify.ts`, `server/profile.ts`, `worker/`, `public/sw.js`, `app/api/follow/`, `app/api/notifications/`, `app/api/spotify/`, `app/api/import/`, `app/api/profile/`, `app/api/push/`.

## Stubs you rely on

`seed/artists.json` and the fixture-backed `getArtist`, `setFollow`, `listNotifications`. Until your worker exists, insert test notification rows by hand in Studio.

## Tasks

1. **Artist page and follow (hour 0 to 3).** `app/(goer)/artist/[id]/page.tsx`: bio line, tags, tonight's and upcoming gigs (from `sets`, each linking to its event page), Follow/Unfollow posting to `/api/follow`. Port the design HTML.
   Done when: the button toggles on the stub.
2. **Follows in the database (hour 3 to 5).** `server/follows.ts`: `setFollow` writes `follows`; `getArtist` reads `artists`. Export a `FollowedTonightStrip` component from `components/artist/` (props: none; it fetches its own data) for dev2 to mount on the Tonight page; do not edit dev2's files, and tell dev2 in chat when it is on `main`.
   Done when: follow rows appear in Studio and the strip lists only followed artists playing tonight.
3. **Inbox (hour 5 to 8).** `app/(goer)/inbox/page.tsx`: list from `/api/notifications`, unread styling, mark read on open, live via `browserDb()` on `notifications`. `listNotifications` reads the table.
   Done when: inserting a row in Studio shows it without a refresh.
4. **Spotify login (hour 8 to 11).** `app/api/spotify/login`: PKCE verifier cookie, redirect to Spotify with scope `user-top-read`, redirect URI `http://127.0.0.1:3000/api/spotify/callback` (not localhost; open the app on 127.0.0.1). Create the Spotify app with the Premium owner account and add the other demo accounts under User Management (owner plus 5 users maximum).
   Done when: login returns to the callback with a code.
5. **Top-artist import builds a profile (hour 11 to 14).** The callback exchanges the code, calls `GET /me/top/artists?time_range=medium_term&limit=50` once and discards the token. `importTopArtists` matches by `spotify_id`, then by `normalizeName` from `lib/names.ts`, keeps `ro_urban`, caps at 10 and writes `taste` rows with a rank. It never follows anyone. Do not rely on Spotify `genres`. Redirect to `/profile`.
   Done when: the demo account lands on `/profile` with at least 3 matched artists in under 10 seconds and `follows` is still empty.
6. **Profile page (hour 14 to 16).** `app/(goer)/profile/page.tsx` from `/api/profile` (`server/profile.ts`): a display name the user can edit, the taste list with a Follow button per artist and a Follow all button (posting to `/api/follow` with `artistIds`), a Connect Spotify button, and for zero matches a list of tonight's gigs. Alerts exist only for artists the user follows.
   Done when: nothing is followed until a button is tapped, and Follow all adds every taste artist at once.
   Demo fallback: in `DEMO_MODE`, `/api/import` loads `seed/spotify_top_artists.json`, and the login button falls back to it on any error; the import then works with the network off.
7. **Push setup (hour 16 to 17).** `public/sw.js` with `push` and `notificationclick` handlers; a Turn on alerts button on the inbox page that registers the service worker and posts the subscription to `/api/push/subscribe` (store in `push_subscriptions`). Generate VAPID keys with `npx web-push generate-vapid-keys`.
   Done when: a subscription row appears after clicking the button in laptop Chrome.
8. **Notifier worker (hour 17 to 21).** `worker/index.ts`, every 15 s using `now()`: insert one `notifications` row per follower (the unique key prevents repeats) for `lineup_added` (set created or changed for a followed artist), `starting_soon` (60 minutes before, and when the time changes) and `on_stage` (set becomes live); then send web push with `web-push` and delete subscriptions that return 404 or 410.
   Done when: adding a followed DJ to tonight's lineup puts a notification row in under 15 seconds, and moving the demo clock to 60 minutes before sends `starting_soon` exactly once.
9. **Support (hour 21 to 24).** Empty and error states. Read the Spotify December 2026 changelog and tell the team if anything changed. iOS push needs the app on the Home Screen; demo push on Android or a laptop.

## Follow-up tasks, round 2 (after the full-app check on main; all inside your own files)

Found when all five streams ran together on `main`. Do them in order, without waiting for anyone. Rebase first (`git fetch && git rebase origin/main`). Touch only your own files; if a problem is in someone else's area, tell the team lead. Test before every push. When done, report on the "done when" lines and stop.

10. **Artist name must not break mid-word.** On `/artist/[id]` the name "RASHID" wraps as "RASHI / D" at 390 px. Scale the heading down for long names (for example a `clamp()` font size) and allow wrapping only between words.
    Done when: the longest seeded artist name fits at 390 px with no broken word.
11. **Alerts end to end.** Run `npm run worker` next to `npm run dev`. Follow an artist, add them to a lineup through `/api/events`, set their set live through `/api/sets/live`, and check the inbox gets `lineup_added` and `on_stage` once each, live without a reload. Fix anything wrong in your files.
    Done when: both alerts appear once each in `/inbox` within about 20 seconds, and you deleted the test rows you created.
12. **Profile in the demo.** On `/profile`, Connect Spotify must fall back to the demo fixture in `DEMO_MODE` and fill the taste list (dev1 wrote `seed/spotify_top_artists.json` with 8 artists). Check that Follow all works and that the Tonight list then shows "Matches your taste".
    Done when: one tap on Connect Spotify in demo mode shows at least 3 taste artists, with no Spotify login needed.

## Merge points

Hour 8: artist page, follow, inbox. Hour 16: Spotify import and fallback. Hour 22: push and notifier.
