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

## Merge points

Hour 8: tonight list and event page. Hour 16: map, going, report crowd. Hour 22: real reads, realtime, polish.
