# dev2: Map, tonight list, event and venue pages

Branch: `dev2/code`. Read `RULES.md` first. Spec: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

Five developers. Your tasks are linear: do them in order. Nothing below waits on another dev; where you touch another stream you use its stub.

Scope: Pulse is the single source of truth for what is on tonight for young adults (lineups, now playing, ticket info, follows, alerts). We never scan, validate or enforce anything at a club. The crowd level is a buzz indicator from "Venue says", "Guests say" and "People going", always labelled with its source.

> **Design:** screens are in `assets/design/`; see its `README.md` for which belong to you. Skip anything out of scope listed there. If a screen you need was not designed, build it from the closest existing screens and shared components as that README describes; do not wait for designers.

## You own

`app/(goer)/map/`, `app/(goer)/tonight/`, `app/(goer)/event/`, `app/(goer)/venue/`, `components/map/`, `server/venues.ts`, `server/going.ts`, `app/api/venues/`, `app/api/going/`, `app/api/ticket-click/`.

## Stubs you rely on

`/api/map-venues` and `/api/discover` (dev1; stubs return fixtures now), `/api/reports` (stub always ok), `lib/auth.ts` (dev5). Design HTML for these screens.

## Tasks

1. **Tonight list (hour 0 to 4).** `app/(goer)/tonight/page.tsx` from `/api/discover`: cards with venue, headliners, start time, entry (free or ticketed), minimum age, now-playing badge, crowd level with its source label, and a Matches your taste badge listing `tasteMatches`. Filter bar: genre, free or ticketed, minimum age, search, and a For you toggle that shows only events with `tasteMatches`. Port the design HTML.
   When dev3's `FollowedTonightStrip` (from `components/artist/`) is on `main`, mount it above the list; until then leave it out.
   Done when: filters change the list on the stub.
2. **Event page (hour 4 to 8).** `app/(goer)/event/[id]/page.tsx` from `getEventPage`: lineup with set times, now playing and up next, ticket info block (entry, minimum age as information only, a Buy tickets or Official page link that calls `/api/ticket-click` first), share link that opens with no login, Open in Google Maps link.
   Done when: the page loads for every seeded event and the share URL works in a private window.
3. **Map (hour 8 to 11).** `app/(goer)/map/page.tsx`: MapLibre map (free vector tiles, e.g. OpenFreeMap or MapTiler) centred on Bucharest from `/api/map-venues`. Pins coloured by level; trend not needed. Show the source label ("Venue says", "Guests say", "People going", or both) and a low-confidence mark; `notEnoughData` shows the neutral pin. Add a blurred heatmap layer weighted by level. Never show raw counts of people inside. Default filter: Happening now.
   Done when: the stub venues each look different and a pin opens its event page.
4. **Going (hour 11 to 13).** An "I'm going" toggle on the event page posting to `/api/going`; `server/going.ts` writes `going` and returns the count. Show "N going".
   Done when: toggling twice returns to the original count in Studio.
5. **Report crowd (hour 13 to 16).** On the event page while it is live: Quiet, Busy, Packed buttons that ask for location once with a short explanation, then post to `/api/reports`. Handle `outside_venue`, `too_soon`, `no_event` and denied location with clear messages. Never send location anywhere else.
   Done when: a report from a faked in-venue location succeeds and a repeat shows the too-soon message.
6. **Venue page and real reads (hour 16 to 18).** `app/(goer)/venue/[id]/page.tsx` lists the venue's events this week; make `server/venues.ts` read the real tables and take level and source from `venueSignal`.
   Done when: a venue page shows its real upcoming events.
7. **Realtime and polish (hour 18 to 22).** `components/map/useRealtimeVenues.ts`: subscribe to `going`, `reports`, `venue_status`, `sets` with `browserDb()`, refetch debounced 2 seconds, update the map and list without reload. Empty and error states, skeletons, tap targets.
   Done when: inserting a report in Studio changes a pin within 5 seconds.
8. **Support (hour 22 to 24).** Demo run-through on a phone-sized browser; fix what breaks in your files.

## Follow-up tasks (after the 8 above; all inside your own files)

Tasks 1 to 8 are done and merged. Do 9 to 13 in order. None of them needs anyone else, so do not wait for a reply. Touch only your own files; if you see a problem in someone else's area, tell the team lead and let the owner fix it. When all are done, report on the "done when" lines and stop.

9. **Re-check on the latest main.** `git fetch && git rebase origin/main`, then run your "done when" checks for tasks 1 to 8 again on port 3012.
   Done when: every check passes on the rebased branch, or you have listed what fails.
10. **Show every venue by default.** Judges should see all 8 venues the moment the map opens. Make "Happening now" start off (all venues shown); tapping it filters as it does now.
    Done when: `/map` shows 8 pins on first load, and tapping "Happening now" shows 6.
11. **Map loading and edges.** While the tiles download, show a "Loading map..." message over the map, and a clear message if the tiles fail. Add bottom padding to the initial fit so no pin sits under the OpenFreeMap credit or the nav.
    Done when: on a slow load the user never sees a blank black box, and every pin is fully visible at 390 x 844.
12. **Test the paths you have not tried.** In the browser: Report crowd `no_event` (a venue with no live event) and `outside_venue` (run with `DEMO_MODE=false` on your port only, then switch back), the ticket link click (check a `ticket_clicks` row appears, then delete it), the share link in a private window, and the "Also close by" chooser on the three overlapping pins. Fix anything that breaks in your files.
    Done when: each path shows the right message or result, and you removed every test row you created.
13. **Clean up your test data.** Delete any rows you created in the shared database (going, reports, ticket_clicks, venue_status). Leave rows you did not create.
    Done when: you can list what you removed.

Known limits, do not fix: low confidence is not shown on Tonight cards (no field for it), and taste matches are always empty on the event page (no user id). Both are by design for this prototype.

## Follow-up tasks, round 2 (after the full-app check on main; all inside your own files)

Found when all five streams ran together on `main`. Do them in order, without waiting for anyone. Rebase first (`git fetch && git rebase origin/main`). Touch only your own files; if a problem is in someone else's area, tell the team lead. Test before every push. When done, report on the "done when" lines and stop.

14. **Mount the followed-DJs strip.** dev3's `FollowedTonightStrip` (from `components/artist/`, no props) is on `main` now. Mount it above the Tonight list as task 1 planned.
    Done when: after following an artist who plays tonight, the strip shows them on `/tonight`; with no follows it shows nothing or an empty hint, never an error.
15. **Use the shared level colours.** dev5 is setting the crowd-level colours in `styles/tokens.css` to the design values. When that is on `main`, replace your local `--p-quiet`, `--p-warming`, `--p-busy`, `--p-packed` with `var(--level-quiet)` and so on. If it is not on `main` yet, skip this task and say so; your current values already match the design.
    Done when: pins, cards and badges use the shared variables and look the same as the dashboard's level colour.

## Redesign (after the functional tasks)

The lead runs these with subagents, one per task, each in its own worktree and branch, and merges them after you approve the screenshots. If you run one yourself, tell the lead first so two agents never edit the same files.

Respect the design by heart. For every screen:
- Open its file in `assets/design/` (see the table in `assets/design/README.md`) and treat it as the spec: layout, order of elements, colours, font families, font sizes and weights, letter spacing, spacing, borders, corner radius, icons and wording. Copy the values from its inline styles; do not invent new ones.
- Render the design file in a browser at 390 x 844 and screenshot it next to your screen at the same size. Fix every visible difference you can; list the rest in your report with the reason.
- The only allowed differences: anything `assets/design/README.md` says to skip (no scans, check-in, "est. inside", "Estimated" or "Verified"; use the crowd level and its source label instead), real data instead of the design's sample text, and states the design does not show (build those from the nearest screen).
- Level colours: quiet `#B3A7A2`, warming `#FF7A52`, busy `#FF9A1F`, packed `#FFE066`.
- Looks only: every behaviour, link, API call and "done when" from your earlier tasks must still work. Typecheck and tests green, then the usual test-before-push.
- Keep it accessible: real buttons and links, labels on icon buttons, 44 px touch targets, 4.5:1 text contrast.
- The header and bottom nav are dev5's: do not restyle them here.

R1. **Map home.** `/map` from `Main.dc.html`. Files: `components/map/`, `app/(goer)/map/`.
    Done when: side-by-side screenshots of `/map`, a tapped pin's sheet and "Happening now" on match the design apart from the allowed differences.
R2. **Tonight, event and venue pages.** `/tonight` from `GoerList.dc.html`; `/venue/[id]` and `/event/[id]` from `Venue.dc.html`, with `VenueNoData.dc.html` for "Not enough data yet", the `CheckIn*` files for the Report crowd states (location ask, success, `too_soon`, `outside_venue`) and `WebShare.dc.html` for the shared link. Files: `app/(goer)/tonight/`, `app/(goer)/event/`, `app/(goer)/venue/`, plus a new `app/(goer)/goer.css`. These pages import `components/map/map.css` today: move their styles into `goer.css` and stop importing `map.css`; do not edit `components/map/` (that is R1).
    Done when: side-by-side screenshots of `/tonight`, an event page with a set on stage, a venue with not enough data, and each Report crowd state match the design apart from the allowed differences.

## Merge points

Hour 8: tonight list and event page. Hour 16: map, going, report crowd. Hour 22: real reads, realtime, polish.
