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

## Merge points

Hour 8: tokens, shell, UI components. Hour 16: demo controls and auth. Hour 22: claim, invites, switcher, demo script.
