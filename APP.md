# Pulse in one page

Read this first. Then read `RULES.md` and your own `devN.md`, or the task you were given.

## What it is

Pulse is a map-first nightlife app for young adults in Romania; the demo runs on Bucharest. It is the single source of truth for what is on tonight: which venues are open, who is playing and when, who is on stage right now, how busy each place is, and how to get tickets.

It has two sides. **Fans** find the night. **Venues and artists** reach the people who already follow their artists or listen to them on Spotify, instead of paying social ads to maybe reach the right crowd.

It is a mobile-first web app (a PWA): it runs in the phone's browser and can be added to the iPhone home screen, where it opens full screen. It runs locally with seeded demo data; there is no deploy yet.

## What it is not

Pulse never scans tickets, validates entry, counts people at a door or enforces rules at a club. It only shows what organizers and guests give it. No data is pulled from Google Maps or scraped from listing sites. Avoid any "Verified", "Estimated", "est. inside", scan or check-in wording.

## Who uses it

- **Fan (goer):** decides where to go. Uses the map and Tonight, opens events and venues, follows artists, taps I'm going, reports how busy it is, gets alerts, connects Spotify.
- **Organizer:** runs a venue. Claims the venue (a person approves it), builds events and lineups, puts artists on stage, sets the venue status, watches the dashboard.
- **Artist:** has a public page with tonight's and upcoming gigs that fans follow.
- **Reviewer:** someone on the Pulse team who approves venue claims.

The header's "Viewing as" switcher changes role in the demo.

## Screens

| Screen | Route | What is on it |
| --- | --- | --- |
| Map (home) | `/map` | Venue pins with flame and level, search, Happening now, followed artists tonight panel, venue sheet on tap |
| Tonight | `/tonight` | Your artists tonight, search, filters (For you, Free, Ticketed, age, genre), event cards with level, source and going count |
| Event | `/event/[id]` | Lineup with times, now playing and up next, tickets, I'm going, Share, Get directions, Report crowd |
| Venue | `/venue/[id]` | Level, tonight's lineup, this week; a "not enough data" state |
| Artist | `/artist/[id]` | Name, genres, Follow, tonight and upcoming gigs, Share |
| Inbox | `/inbox` | Alerts: added to a lineup, starting soon, on stage now; unread state; live |
| Profile | `/profile` | Display name, Connect Spotify, your taste with Follow and Follow all |
| Organizer dashboard | `/org/[venueId]` | People going, followers to notify, ticket-link clicks, level now, on stage, events |
| Event builder | `/org/[venueId]/events` | Event form, artist picker ("Did you mean ...?"), set times, tickets |
| Live stage | `/org/[venueId]/live` | Now on stage, next artist, venue status buttons, close the night |
| Claim a venue | `/claim` | Claim an existing venue or add a missing one |
| Review claims | `/admin/claims` | Pending claims, approve or reject |
| Demo controls | `/demo` | Demo clock, Replay, Reset demo (not shown to users) |

## How the busy level works

A buzz indicator, not a headcount: **Quiet, Warming, Busy or Packed**, from three sources, always labelled:

- **Venue says:** the organizer sets it.
- **Guests say:** people at the venue report it (location-checked within 150 m, once per 30 minutes; counts once 3 people reported).
- **People going:** from I'm going taps, before the night.

With none of them the venue shows "Not enough data yet". When sources disagree, the app says so. The logic lives in `lib/heat/index.ts` only.

## Brand as it is today

- **Logo:** a circle cut by vertical stripes, next to the word PULSE (from the intro video). Home-screen icon: the mark above spaced-out PULSE.
- **Palette:** warm near-black `#0b0a09`, off-white `#f2eee6`, accent green `#7ee0a8`. Levels: quiet `#B3A7A2`, warming `#FF7A52`, busy `#FF9A1F`, packed `#FFE066`.
- **Type:** Big Shoulders Display for screen titles, IBM Plex Sans for text, JetBrains Mono for times and numbers.
- **Shell:** header with logo and the "Viewing as" pill; bottom bar with icons for Map, Tonight, Inbox and Profile.
- Tokens live in `styles/tokens.css`. The original designers' screens are in `assets/design/` (see its README for what is out of scope).

## How it will make money (direction, not built)

- **Free for fans, always.**
- **Paid promotion:** venues and artists pay to reach fans who follow their artists or match by Spotify taste. Always labelled "Promoted"; it changes order, never the crowd level.
- **Quiet-hour push:** a quiet venue sends an offer to taste-matched fans nearby, only possible because Pulse knows it is quiet now.
- **Ticket and booking fees:** affiliate first, own checkout later.

The crowd level is never for sale.

## Redesign brief

Goal: one confident nightlife look across every screen, so a fan understands "where is it alive tonight" in two seconds, and an organizer feels in control in one tap.

- **Keep:** every behaviour, route and label above; the three source labels; the level names and colours; accessibility (44 px touch targets, 4.5:1 contrast, real buttons and links, reduced-motion paths).
- **Priorities:** the map and Tonight first; then event, venue and artist; then inbox and profile; then the organizer screens; claim, admin and demo last.
- **Leave room for later:** a "Promoted" label on cards and pins, a presale or offer badge on events.
- Change looks only. If a redesign needs new behaviour, write it down and ask first.

## Words you will see

- **Level / Source:** see above. **Taste:** artists from a Spotify import (`taste` table). **Follow:** an explicit choice (`follows`).
- **Pending artist / claim:** created but not yet approved.
- **`DEMO_MODE`:** demo-only behaviour: clock, Replay, skipped location checks, anyone may review claims.

## Where things live

```
app/        pages (goer, org, claim, admin, demo) and API route handlers
components/ UI, one folder per area (map, artist, org, shell, ui)
styles/     tokens.css: colours, type, spacing, shell
lib/        types (frozen), heat, time, auth, names, config
server/     server functions
worker/     the notifier loop (npm run worker)
seed/       demo data and scripts (npx tsx seed/reset.ts)
supabase/   migrations
assets/design/  the designers' original HTML (read only)
```
