# dev5: App shell, auth, claim, demo tools

Branch: `dev5/code`. Read `RULES.md` first. Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

Five developers. Your tasks are linear: do them in order. Nothing below waits on another dev; where you touch another stream you use its stub.

Scope: Pulse is the single source of truth for what is on tonight for young adults (lineups, now playing, ticket info, follows, alerts). We never scan, validate or enforce anything at a club. The crowd level is a buzz indicator from "Venue says", "Guests say" and "People going", always labelled with its source.

> **Design:** screens are in `assets/design/`; see its `README.md` for which belong to you. Skip anything out of scope listed there. If a screen you need was not designed, build it from the closest existing screens and shared components as that README describes; do not wait for designers.

## You own

`app/layout.tsx`, `app/page.tsx`, `app/demo/`, `app/claim/`, `app/admin/`, `components/shell/`, `components/ui/`, `styles/`, `public/` (except `public/sw.js`), `lib/auth.ts`, `server/claims.ts`, `server/demo.ts`, `app/api/claims/`, `app/api/demo/`, `app/api/recap/`.

## Stubs you rely on

Fixture venues and sets, the `now()` helper, the `going`, `reports` and `venue_status` tables from the base migration, `lib/supabase.ts` (import it; dev1 owns it).

## Tasks

1. **Tokens and shell (hour 0 to 3).** Read `/assets/design/`; fill `styles/tokens.css` with the real colours, type and spacing and tell the team. Port the app frame into `components/shell/Shell.tsx` (nav: Map, Tonight, Inbox, Profile); fix mobile viewport and safe areas.
   Done when: every page shows the real frame and `npm run typecheck` is green.
2. **Shared UI (hour 3 to 6).** `components/ui/`: Button, Card, Badge (level, source label, low-confidence mark), Skeleton. Match the design HTML. Post the export list in chat.
   Done when: each component renders in a scratch section on `/demo`.
3. **Demo controls (hour 6 to 10).** `app/demo/page.tsx` plus `server/demo.ts`: set the demo clock; Replay inserts a scripted run of going taps, guest reports and venue status changes for the hero event using `now()` times (use `serverDb()` directly); Reset runs dev1's reset command once it exists. Everything behind `DEMO_MODE`.
   Done when: the clock moves and Replay moves the hero pin from Quiet to Packed once dev1's query lands.
4. **Auth and membership (hour 10 to 13).** `lib/auth.ts`: `getUserId()` from a cookie that creates an anonymous id; `hasRole` reads `venue_members`; in `DEMO_MODE` it returns true so no stream is ever blocked.
   Done when: with `DEMO_MODE=false`, a user with no `venue_members` row gets a 403 from an organizer write.
5. **Claim a venue, with a human in the loop (hour 13 to 17).** `app/claim/page.tsx` is a form: contact name, role, work email, phone, an evidence link (the venue's page that lists them, or their ticketing or business page) and a note. The form also has a Venue not listed? Add it path: venue name, address and an optional map pin go in the claim as `newVenue`, and approval creates the venue first (no data is pulled from Google Maps). `requestClaim` stores it as `pending` and the page shows "Under review, usually 1 to 2 business days"; nothing is editable until approval. `app/admin/claims/page.tsx` is the review queue for the Pulse team (`isAdmin`, open to anyone in `DEMO_MODE`): evidence, contact details, Approve or Reject with a note. `decideClaim` approval creates the venue when it is new, then the `owner` row in `venue_members`, and marks the venue claimed; the claim page shows the new status. Reset in `server/demo.ts` inserts one pending claim so the demo can show the loop.
   Done when: a new user submits a claim, a reviewer approves it, and the user then reaches that venue's organizer area; a rejected or pending claim gets a 403 on organizer writes.
6. **Invites and role switcher (hour 17 to 20).** The owner invites managers by link. `components/shell/RoleSwitcher.tsx`: Goer plus one entry per venue the user belongs to; in `DEMO_MODE` it can impersonate any role.
   Done when: an invited manager can edit that venue's events and nothing else.
7. **Artist night card, only if on schedule (hour 20 to 22).** `app/api/recap/[eventId]/route.ts`: render venue, date, set time and the night's peak level to a PNG with `satori`. Skip if behind; it is not in the demo script.
8. **Demo script and freeze (hour 22 to 24).** Write a numbered demo script that exercises every stream, rehearse it twice on `127.0.0.1`, freeze `main` at hour 23.

## Follow-up tasks, round 2 (after the full-app check on main; all inside your own files)

Found when all five streams ran together on `main`. Do them in order, without waiting for anyone. Rebase first (`git fetch && git rebase origin/main`). Touch only your own files; if a problem is in someone else's area, tell the team lead. Test before every push. When done, report on the "done when" lines and stop.

9. **Crowd-level colours must match everywhere.** The map and Tonight list use the design's colours (packed is yellow), but `styles/tokens.css` makes packed red and quiet blue, so the same venue looks different on the dashboard. Set `--level-quiet`, `--level-warming`, `--level-busy`, `--level-packed` to quiet `#B3A7A2`, warming `#FF7A52`, busy `#FF9A1F`, packed `#FFE066` (taken from `assets/design/Main.dc.html`) and check your badges still have 4.5:1 contrast on the dark background.
    Done when: a Packed venue has the same colour on `/map`, `/tonight` and `/org/v1`. Tell dev2 it is on `main`.
10. **Shared components match the design.** `components/ui/` (Button, Card, Badge) and the demo, claim and admin screens use rounded purple buttons, unlike every other screen and the files in `assets/design/`. Restyle them from the design: square or lightly rounded corners, the design's accent instead of purple, the same type as the other screens. Change only your files.
    Done when: `/demo`, `/claim` and `/admin/claims` look like the same app as `/tonight` and `/org/v1`.
11. **Bottom nav and page padding.** The fixed bottom nav covers the end of long pages, and its links are about 22 px tall. Add bottom padding to the main area equal to the nav height, and make each nav link at least 44 px tall.
    Done when: the last line of `/event/[id]` and `/profile` is visible above the nav at 390 x 844, and every nav link is at least 44 px tall.
12. **Run reset and replay against a real database.** Your commit says replay was unchecked because Supabase was not running. Start it (`npm run db:start`), load the seed (`npx tsx seed/reset.ts`), then use Reset demo and Replay hero event on `/demo`. Reset must leave a clean state with the one pending claim in `/admin/claims`. dev1's scenarios are `quiet-early`, `peak-midnight` and `last-call` if you want them as buttons.
    Done when: Reset gives the same state twice in a row, the pending claim shows in the review queue, and Replay moves the dashboard numbers.
13. **Full rehearsal.** With `npm run dev` and `npm run worker` running on the latest `main`, go through your demo script start to finish on a 390 px window. Write down every step that fails, with the page and what happened. Fix only what is in your files; send the rest to the team lead.
    Done when: you have a list of failing steps (or none), each with its owner.
14. **Demo clock must reach the worker.** Setting the clock on `/demo` only changes `now()` inside the Next server, so the notifier worker never sees it and alerts fire on the wrong time. When the demo controls set or clear the clock, also write `DEMO_CLOCK=<iso>` (or an empty value) into `.env.local`, the way dev1's `seed/scenarios.ts` does; the worker re-reads it every tick. Write your own small helper in your files; do not edit `seed/`.
    Done when: with `npm run worker` running, setting the clock on `/demo` changes the time the worker logs on its next tick, and clearing it goes back to live time.
15. **Demo laptop checklist.** Add a "Before the demo" section at the top of `app/demo/DEMO_SCRIPT.md`: run `npm run db:start` and `npx tsx seed/reset.ts`; generate push keys on that laptop with `npx web-push generate-vapid-keys` and put them in `.env.local`; start `npm run dev` and `npm run worker` together; open `http://127.0.0.1:3000`, not localhost; the Spotify login needs a Spotify app Client ID in `.env.local`, and without it use the demo fallback; press Reset demo once.
    Done when: someone who has never run the app can follow the section on a fresh laptop and reach the first demo step.

**Redesign note (from the team lead):** the lead is restyling the header and bottom nav (`components/shell/`, `app/layout.tsx`) with a subagent. Do not edit those files, and skip the header and nav parts of tasks 10 and 11. Do task 16 first.

16. **Reset must keep the demo clock (do this first, it breaks the demo).** Since your last push, Reset demo writes an empty `DEMO_CLOCK=` to `.env.local`, so the app falls back to real time. Before the night starts that makes every venue Quiet and nothing is on stage, which is what judges would see right after a reset. Reset should set the clock to the demo's default time (`2026-12-12T23:45:00+02:00`, the peak of the seeded night; put it in one constant in your files) and write that to `.env.local`, not an empty value. Clearing the clock should stay a separate, deliberate button ("Use real time").
    Done when: after Reset, `.env.local` holds the default `DEMO_CLOCK`, `/map` shows the seeded levels (Sunet & Lumină and Lac Verde Packed), and a test covers it.

## Merge points

Hour 8: tokens, shell, UI components. Hour 16: demo controls and auth. Hour 22: claim, invites, switcher, demo script.
