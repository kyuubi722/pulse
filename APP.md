# Pulse in one page

Read this first. Then read `RULES.md` and your own `devN.md`. The full spec is the Pulse app plan doc: https://claude.ai/artifact/X3JyLy91AV8h7uavwbBVx4

## What it is

Pulse is a map-first nightlife app for young adults in Romania (the demo runs on Bucharest). It is the single source of truth for what is on tonight: which venues are open, who is playing and when, who is on stage right now, how busy a place is, and what the ticket situation is. It is a concept for a 24-hour hackathon pitch, not a production product: it runs locally on one laptop with seeded data, and we sell the idea. It must still work for real in the demo.

## What it is not

Pulse never scans tickets, validates anything, counts people at a door or enforces rules at a club. It only shows information that organizers and guests give it. No data is pulled from Google Maps or scraped from listing sites.

## The three kinds of users

- **Goer:** a young adult deciding where to go. Sees the map and the Tonight list, opens event pages, follows artists, taps "I'm going", reports how busy a venue is, and gets alerts.
- **Organizer:** runs a venue. Claims the venue (a person on the Pulse team approves it), builds events and lineups, taps Now on stage, optionally sets the busy level, sees demand counters, and invites managers.
- **Artist or DJ:** has a page with tonight's and upcoming gigs, which goers can follow.

## The main features

1. **Tonight list and map:** all open events, filters for genre, free or ticketed, minimum age and a text search; map pins coloured by busy level.
2. **Event page:** lineup with set times, now playing and up next, ticket info (free or ticketed, minimum age shown but never checked, buy link), share link, Going and Report crowd buttons.
3. **Follow and alerts:** follow an artist; get an inbox alert (and push where supported) when they are added to a lineup, about to start, or on stage.
4. **Spotify profile:** log in with Spotify; Pulse reads your top artists once and saves the Romanian urban ones it knows as your taste profile. It never follows anyone for you; you tap Follow, or Follow all. The Tonight list then marks events that match your taste.
5. **Organizer tools:** event builder with a searchable artist picker (so "candy boy" and "CandyBoy" are one artist), Open tonight, Now on stage, venue status, duplicate event, dashboard counters.
6. **Venue claims:** a form with contact details and an evidence link, reviewed by a human. A venue missing from the list is added through the same form.

## How the busy level works

A buzz indicator, not a headcount, from three sources, always labelled on the map:

- **Venue says:** the organizer taps Quiet, Busy or Packed (optional).
- **Guests say:** guests inside the venue tap how busy it is; the median of the last 45 minutes counts once at least 3 different people have reported.
- **People going:** before the night, from "I'm going" taps, scaled by an assumed show rate.

With none of them the pin says "Not enough data yet". All the logic and constants live in `lib/heat/index.ts` and nowhere else.

## Words you will see

- **Level:** Quiet, Warming, Busy or Packed. **Source:** which of the three signals produced it.
- **Taste:** the artists from a user's Spotify import, saved in the `taste` table. **Follow:** an explicit choice, saved in `follows`.
- **Pending artist / claim:** created but not yet verified or approved.
- **`DEMO_MODE`:** a flag that turns on demo-only behaviour: the replay, the demo clock, skipped location checks, anyone may review claims. With it off, the app follows the real rules.
- **Stub:** a function that already returns fixture data so your screen works before the real implementation exists.

## Where things live

```
app/        pages (goer, org, claim, admin, demo) and API route handlers
components/ UI, one folder per stream
lib/        types (frozen), heat, time, auth, names, config
server/     server functions; stubs until their owner fills them
worker/     the notifier loop
seed/       demo data and scripts
supabase/   migrations
assets/design/  the designers' HTML (read only)
```
