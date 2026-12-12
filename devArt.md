# devArt: the new frontend

You implement the whole new frontend of Pulse from the version 2 design in `assets/design/`. You own the look of every screen; you change no behaviour. Read in this order: `APP.md`, `assets/design/README.md`, this file, then `RULES.md` (its ownership table does not apply to you, everything else does). `AGENTS.md` matters: this Next.js version has breaking changes, its docs are in `node_modules/next/dist/docs/`.

## Setup

- Work on the branch `devArt/code`, made from the latest `main`. Nobody else changes the frontend while you work; the other devs only touch server, data and API code.
- `npm install` if needed, `npm run db:start`, `npx tsx seed/reset.ts` once, then `npm run dev`. Open `http://127.0.0.1:3000` (not localhost) in Chrome with the phone view (F12, then Ctrl+Shift+M, 390 x 844).
- Do not run `seed/reset.ts`, scenarios or `supabase db reset` again while others use the same database. Do not press Reset or Replay on `/demo` unless you work alone. If you create rows to reach a state (a report, a going, a follow), delete them afterwards.
- Push to `devArt/code` after each task that is green. The team lead reviews screenshots and merges into `main`; never push to `main` yourself.

## What you may change

- Pages and their parts: `app/(goer)/**`, `app/org/**`, `app/claim/**`, `app/admin/**`, `app/demo/page.tsx` and its client parts, `app/layout.tsx`.
- Components and styles: `components/**`, `styles/**`, `app/**/*.css`, `public/` images and icons.
- You may split a page into smaller components or add new presentational components.

## What you must not change

- `lib/**` (types, heat logic, time, auth, config), `server/**`, `app/api/**`, `worker/**`, `seed/**`, `supabase/**`, `package.json`, `tsconfig.json`, `next.config.mjs`.
- Data fetching and actions in pages: keep every `fetch` call, server function call, form action, route, query string and redirect exactly as it is. Change the markup and styles around them.
- If a design needs data or an action the app does not have, do not build it. Show what exists, and list the gap in your report.

## Behaviour that must still work (check each after your change)

- Map: pins with level and trend, heat, low-confidence ring, dashed no-data pin, tap a pin to open the venue sheet, "Also close by", search (venue or artist), Happening now (off by default), locate button, artists tonight panel, loading and tile-failure messages, fit to all venues, live updates.
- Tonight: your artists tonight, search, For you, Free, Ticketed, age and genre filters, "Matches your taste", level, source label and going count on cards, live updates.
- Event: lineup with times and artist links, now playing and up next, tickets and Buy link (ticket clicks are counted), I'm going (count changes), Share, Get directions, Report crowd with all its results (sent, too soon, outside the venue, nothing on, no permission). Unknown ids show the 404 page.
- Venue (with and without data), Artist (Follow, gigs, Share), Inbox (unread, mark read, live), Profile (display name, Connect Spotify, Follow, Follow all).
- Organizer: dashboard numbers, event builder with the artist picker ("Did you mean ...?", Add new only after "None of these"), set times, tickets, edit, duplicate for next week, live stage (on stage, next, venue status, close the night, undo), realtime refresh.
- Claim (existing venue and "Venue not listed? Add it"), review claims (approve, reject), role switcher, demo controls.

## Fixed rules

- Labels stay: the source labels "Venue says", "Guests say", "Venue says + Guests say", "People going"; the levels Quiet, Warming, Busy, Packed and their colours (quiet `#B3A7A2`, warming `#FF7A52`, busy `#FF9A1F`, packed `#FFE066`); "Not enough data yet".
- Never show "Verified", "Estimated", "est. inside", scans or check-in wording, even where a design shows it.
- Keep the approved shell unless a design file clearly replaces it: the striped-circle logo with PULSE in the header, the "Viewing as" pill, the bottom bar with icons for Map, Tonight, Inbox and Profile, its height (`--nav-height: 47px` plus the reduced iPhone inset in `styles/tokens.css`), and the iPhone home-screen settings in `app/layout.tsx`. If the design differs from this, ask before changing it.
- Shared values go in `styles/tokens.css` (colours, type, spacing, radius, motion); screens use the variables, not new hard-coded values.
- Accessibility: real buttons and links, labels on icon buttons, 44 px touch targets, 4.5:1 text contrast, visible focus, `prefers-reduced-motion` respected.
- Leave room for later: a "Promoted" label on cards and pins, and an offer or presale badge on events. Do not build them; make sure the layouts can take them.
- Out of scope: `ArtistMe` and `ArtistInbox` (no artist view will be built), `ConceptA` and `ConceptB` (reference only).

## How to port a screen

1. Open the design file and render it in a browser at 390 x 844. Its inline styles are the spec: copy colours, fonts, sizes, weights, letter spacing, spacing, radius and wording. Do not invent values.
2. Change the app screen. Real data replaces the design's sample text.
3. Screenshot the app at 390 x 844 next to the design and fix every visible difference you can. Note the rest with the reason.
4. States the design does not show (empty, loading, error, long names, many items): build them from the nearest screen.
5. `npm run typecheck` and `npm test` must pass. Click through the behaviour list for that screen.

## Tasks, in order

1. **Tokens and shared parts.** Read all v2 screens and collect their palette, type scale, spacing, radius and recurring parts (buttons, chips, cards, list rows, sheets, dialogs, level badges and flames). Put them in `styles/tokens.css` and `components/ui/`. Done when: the existing screens still render, typecheck and tests pass.
2. **Map.** `Main.dc.html` and `MapVenue.dc.html` for `/map` and its venue sheet. Done when: side-by-side screenshots of the map, a tapped pin and Happening now on match, and the map behaviour list works.
3. **Tonight.** `Tonight.dc.html` for `/tonight`. Done when: screenshots match with and without followed artists, filters work.
4. **Event and Report crowd.** `Event.dc.html`, then `ReportCrowd`, `ReportSent`, `ReportTooSoon`, `ReportTooFar`, `ReportNoEvent`, `ReportNoPermission`, and `WebShare` for the shared link. Done when: the event page and each report state match (reach states without writing rows: mock location and the reply in the browser).
5. **Venue.** `Venue.dc.html` and `VenueNoData.dc.html`. Done when: both states match.
6. **Artist, Inbox, Profile.** `Artist.dc.html`, `Inbox.dc.html`, `Profile.dc.html`. Done when: they match, and Follow, mark read and Connect Spotify still work.
7. **Organizer.** `OrgDashboard`, `OrgEvent`, `OrgLineup`, `OrgLive`, `OrgLiveUndo`, `OrgClosed`. Done when: they match, and the full organizer flow works (create an event, pick artists, set someone on stage, change status, close the night).
8. **Claim, review, role switch, demo.** `Claim`, `ClaimSent`, `AdminClaims`, `RoleSwitch`, `Demo`. Done when: they match, and a claim can be sent and approved.
9. **Whole-app pass.** Go through every screen on a phone-sized window in order: map, Tonight, event, report, venue, artist, inbox, profile, organizer, claim, admin, demo. Fix inconsistencies between screens (spacing, type, buttons). Run `npm run build` once to make sure the production build passes.
    Done when: the build passes, typecheck and tests are green, and you have one screenshot of every screen.

## Report after each task

Write in short sentences: what changed, the screenshot paths (design and app side by side), differences from the design you could not fix and why, any design element that needs data or behaviour the app does not have, and what you did not check.
