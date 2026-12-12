# dev4: Organizer: events, lineup, status, dashboard

Branch: `dev4/code`. Read `RULES.md` first. Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

Five developers. Your tasks are linear: do them in order. Nothing below waits on another dev; where you touch another stream you use its stub.

Scope: Pulse is the single source of truth for what is on tonight for young adults (lineups, now playing, ticket info, follows, alerts). We never scan, validate or enforce anything at a club. The crowd level is a buzz indicator from "Venue says", "Guests say" and "People going", always labelled with its source.

> **Design:** screens are in `assets/design/`; see its `README.md` for which belong to you. Skip anything out of scope listed there. If a screen you need was not designed, build it from the closest existing screens and shared components as that README describes; do not wait for designers.

## You own

`app/org/[venueId]/page.tsx`, `app/org/[venueId]/events/`, `app/org/[venueId]/live/`, `components/org/`, `server/events.ts`, `server/status.ts`, `app/api/events/`, `app/api/sets/`, `app/api/status/`.

## Stubs you rely on

Fixture venues, events and sets; `lib/auth.ts` (dev5; always allowed in `DEMO_MODE`). The organizer is how events get into the single source of truth, so this stream is the supply side: keep every form short.

## Tasks

1. **Event builder UI (hour 0 to 4).** `app/org/[venueId]/events/page.tsx`: title, date and times, capacity, description, entry (free or ticketed), minimum age, buy link (or official venue page), lineup rows (artist picker with search from `/api/artists/search`, and set times), Open tonight switch. Port the design HTML. Post to `/api/events`.
   An organizer never types a free-text artist: they pick from the search results (so "candy boy" finds "CandyBoy"). If nothing matches, an Add new artist button first shows "Did you mean ...?" for near matches, then calls `POST /api/artists/search` to create a pending artist, which appears in the lineup marked unverified.
   Done when: the form submits and the stub returns the saved event, and picking or adding an artist both work.
2. **Events in the database (hour 4 to 8).** `server/events.ts` `upsertEvent`: write `events` and `sets` (replace the set list); `status` `open` when Open tonight is on; validate that minimum age is a whole number and the buy link is an http or https URL. Every write calls `hasRole(userId, venueId, ["owner","manager"])` from `lib/auth.ts`.
   Done when: saving shows rows in Studio and a user without a role gets a 403 outside `DEMO_MODE`.
3. **Now on stage (hour 8 to 11).** `app/org/[venueId]/live/page.tsx`: a Now on stage button per set; `setNowOnStage` sets that set to `live` and the previous live set to `done`. Editing a set time updates one row and shows "Changes sent to N followers" (count from `follows`).
   Done when: dev2's event page shows the new now playing after the press.
4. **Venue status (hour 11 to 13).** On the same page, Quiet, Busy, Packed buttons posting to `/api/status`; `server/status.ts` `setVenueStatus` checks the role, requires an open event, inserts into `venue_status`. It is optional for organizers and labelled "Venue says" on the map.
   Done when: a press changes the pin's source label on dev2's map once dev1's query lands.
5. **Dashboard (hour 13 to 16).** `app/org/[venueId]/page.tsx`: demand counters for the event: people going, followers who will be notified, ticket-link clicks, current level and source.
   Done when: Replay in the demo moves the numbers.
6. **Edit and duplicate (hour 16 to 19).** Edit an existing event and a Duplicate for next week, so a regular night is entered once.
   Done when: duplicating an event creates a draft a week later with the same lineup structure.
7. **Hardening (hour 19 to 22).** Empty states, confirmation before closing an event, large tap targets for phone use.
8. **Support (hour 22 to 24).** Demo run-through; fix what breaks in your files.

## Follow-up tasks, round 2 (after the full-app check on main; all inside your own files)

Found when all five streams ran together on `main`. Do them in order, without waiting for anyone. Rebase first (`git fetch && git rebase origin/main`). Touch only your own files; if a problem is in someone else's area, tell the team lead. Test before every push. When done, report on the "done when" lines and stop.

9. **Picker: suggest before adding.** When the search has a close match (for example "kilafonic" finds Killa Fonic), show "Did you mean Killa Fonic?" and hide "Add new artist" until the organizer taps "None of these". Show "Add new artist" straight away only when there are no results.
    Done when: "kilafonic" shows the suggestion and no add button; "candyboi" (no match) shows "Add new artist"; picking the suggestion fills the row with the existing artist id.
10. **Fix the hydration error on the event builder.** `/org/[venueId]/events` logs "A tree hydrated but some attributes of the server rendered HTML didn't match" (Next shows "1 Issue"). It is probably a default date or time computed from the clock during render. Compute those defaults once on the server (from `now()`) and pass them in, or set them in an effect.
    Done when: opening the page in the browser logs no hydration error and the default date is the demo clock's date.
11. **Permission check by hand.** On your own port only, run with `DEMO_MODE=false` and confirm a user without a `venue_members` row gets 403 from `/api/events`, `/api/sets/live` and `/api/status`; then switch back to `DEMO_MODE=true`.
    Done when: all three return 403 for a non-member and work for an owner row you create; you deleted that row afterwards.

## Merge points

Hour 8: event builder saving. Hour 16: now on stage, status, dashboard. Hour 22: duplicate and hardening.
