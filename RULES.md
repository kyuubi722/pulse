# Pulse team rules

Five developers, one repo, 24 hours. These rules exist so nobody blocks anybody.

**Read in this order before writing code:** `APP.md` (what Pulse is, one page), this file, then your own `devN.md` (your tasks, in order).
The full spec is the Pulse app plan doc: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4 (if this and the spec disagree, the spec wins; tell the team).

## Branches

- Each dev works only on their own branch: `dev1/code`, `dev2/code`, ... `dev5/code`. Never commit to `main` directly.
- Branch from `main`. Commit small and often; push your branch at least every hour.
- Merge to `main` through a pull request at the three merge points: **hour 8, hour 16, hour 22**. Rebase on `main` first (`git fetch && git rebase origin/main`), run `npm run typecheck && npm test`, then open the PR. Another dev approves; do not self-merge a red PR.
- Between merge points, do not wait for anyone. You work against the stubs described below.

## Test before you push

- No push without testing your own work. Before every `git push`, run `npm run typecheck && npm test` and fix every failure.
- Also run the feature you changed and check its "done when" line from your `devN.md`: open it in the browser at `http://127.0.0.1:3000` or call its `/api/...` route and look at the response. Passing typecheck alone does not count.
- Add or update a Vitest test for any new logic (a branch, a parser, a filter, a permission check). Pure UI wiring can be checked by hand.
- If you cannot run something (Docker is down, no network), say so in the commit message and in the PR. Never claim it was tested when it was not.
- Do not push a red branch. Fix it, or push and mark the PR as draft with what fails.
- This applies to AI agents too: an agent must run these checks itself and report the output before pushing.

## Ownership: you only edit what you own

| Dev | Stream | Owns (only this dev edits) |
| --- | --- | --- |
| dev1 | Data, discovery list, crowd level | `supabase/`, `seed/`, `lib/heat/`, `lib/supabase.ts`, `server/map.ts`, `server/discover.ts`, `server/reports.ts`, `server/artists.ts`, `lib/names.ts`, `app/api/map-venues/`, `app/api/discover/`, `app/api/reports/`, `app/api/artists/` |
| dev2 | Map, tonight list, event and venue pages | `app/(goer)/map/`, `app/(goer)/tonight/`, `app/(goer)/event/`, `app/(goer)/venue/`, `components/map/`, `server/venues.ts`, `server/going.ts`, `app/api/venues/`, `app/api/going/`, `app/api/ticket-click/` |
| dev3 | Artists, follows, Spotify, inbox, notifications | `app/(goer)/artist/`, `app/(goer)/inbox/`, `app/(goer)/profile/`, `components/artist/`, `server/follows.ts`, `server/spotify.ts`, `server/profile.ts`, `worker/`, `public/sw.js`, `app/api/follow/`, `app/api/notifications/`, `app/api/spotify/`, `app/api/import/`, `app/api/profile/`, `app/api/push/` |
| dev4 | Organizer: events, lineup, status, dashboard | `app/org/[venueId]/page.tsx`, `app/org/[venueId]/events/`, `app/org/[venueId]/live/`, `components/org/`, `server/events.ts`, `server/status.ts`, `app/api/events/`, `app/api/sets/`, `app/api/status/` |
| dev5 | Shell, auth, claim, demo tools | `app/layout.tsx`, `app/page.tsx`, `app/demo/`, `app/claim/`, `app/admin/`, `components/shell/`, `components/ui/`, `styles/`, `public/` (except `public/sw.js`), `lib/auth.ts`, `server/claims.ts`, `server/demo.ts`, `app/api/claims/`, `app/api/demo/`, `app/api/recap/` |

Frozen files nobody edits on a dev branch: `lib/types.ts`, `lib/time.ts`, `lib/config.ts`, `server/_fixtures.ts`, `package.json`, `tsconfig.json`, `RULES.md`, `dev*.md`, `/assets/design/`.

- Need a new dependency, a type change or a new table column? Message the team; one person changes it in a single PR to `main` and everyone rebases. Do not edit a frozen file in your branch.
- Need something from another stream's files? Do not edit them. Use the stub, or ask the owner.
- Add your own helper files freely inside your owned folders. New files outside your owned folders: ask first.

## Where streams touch (and how they do not collide)

Every file has exactly one owner. These are the only places two streams meet, each through a fixed contract:

| Meeting point | Producer | Consumer | Contract |
| --- | --- | --- | --- |
| Discovery, map and report data | dev1 | dev2 | `/api/discover`, `/api/map-venues`, `/api/reports` and `lib/types.ts` |
| Artist search | dev1 | dev4 | `/api/artists/search`, `/api/artists` (create pending) |
| Taste matches | dev3 (writes `taste`) | dev1 fills `tasteMatches`, dev2 shows it | `EventListItem.tasteMatches` |
| Followed-tonight strip | dev3 | dev2 mounts it | `FollowedTonightStrip` in `components/artist/`, no props |
| Auth and roles | dev5 | dev1 to dev4 | `getUserId`, `hasRole`, `isAdmin` in `lib/auth.ts` |
| Shared UI and tokens | dev5 | everyone | `components/ui/`, `styles/tokens.css` |
| Event and set writes | dev4 | dev1 reads, dev3 notifier reads | tables `events`, `sets`; alerts fire from the worker, never from dev4 code |

Rules that follow from this:

- The database is dev1's. Schema changes go in a new numbered file in `supabase/migrations/`, written only by dev1; ask dev1 for a column.
- If you need a shared component that does not exist, build a local one inside your own folder; dev5 may adopt it later.
- Never import from another stream's component folder, except the exports in the table above.
- A stub that is still a stub is not a bug in your work. Report it to the owner and keep going.

## Stubs: how you never wait

The base commit ships every server function as a stub returning fixture data from `seed/` (see `server/_fixtures.ts`), and every API route already calls it. So:

- UI devs build against `/api/...` today; the owner of the server file replaces the stub body later without changing its signature.
- Signatures in `server/*.ts` and shapes in `lib/types.ts` are the contract. Do not change them.
- `lib/auth.ts` (dev5) is stubbed to a demo user with all roles in `DEMO_MODE`.

## Product scope

Pulse is the single source of truth for what is on tonight for young adults: venues, lineups, who is on stage now, ticket info, follows and alerts. We do not replace or enforce anything at a club's door: no QR scanning, no ticket validation, no door counter.

## Crowd level (heat)

A buzz indicator, never a headcount, from three signals and always labelled with its source:

- "Venue says": the organizer taps Quiet, Busy or Packed from the lineup page (optional).
- "Guests say": guests inside the venue tap Quiet, Busy or Packed; median of the last 45 minutes, at least 3 different people.
- "People going": count of "I'm going" taps before the night, scaled by an assumed show rate.

With none of them the pin shows "Not enough data yet". Constants and logic live only in `lib/heat/index.ts`.

## Design

- The finished design is HTML in `/assets/design/`. Port its markup to React components with the same class names; do not redesign. Text becomes props, lists become data.
- Colours, type and spacing come from `styles/tokens.css` (dev5). Use the variables, not hard-coded values.
- Copy and layout changes go to the designers.

## Code rules

- TypeScript strict. No `any` unless commented why.
- Every read of "now" uses `now()` from `lib/time.ts`. Every demo-only behaviour sits behind `DEMO_MODE` from `lib/config.ts`.
- Permission checks live in server functions, not in the UI.
- Never commit secrets: `.env.local` is ignored; copy `.env.example`.
- Location is personal data: ask once with a short explanation, use it only for the request, never store coordinates; store only a venue id and a timestamp.
- Heat constants live only in `lib/heat/index.ts`.
- Keep it small: build only what your plan lists, in order. Anything tagged Roadmap is not built.

## Run it

```
npm install
cp .env.example .env.local
npm run db:start          # local Supabase, needs Docker (dev1 first; others may use stubs without it)
npm run dev               # open http://127.0.0.1:3000  (not localhost: Spotify login needs 127.0.0.1)
npm run worker            # notifier loop (dev3)
npm run typecheck && npm test
```

## When you finish your list

Run your "done when" checks again on the latest `main`, then tell the team and ask who needs help. Do not start someone else's tasks without telling them.
