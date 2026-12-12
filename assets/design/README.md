# Pulse design, version 2

These are the screens from the team's design canvas, "Pulse app design" (https://claude.ai/artifact/Atix7dTHqPGtdiwUnWpfTg), copied on 2026-12-12. Each `.dc.html` file is one phone screen (390 x 844) exported from the canvas; `canvas.json` is the canvas layout. Read them as the spec: layout, colours, type, spacing and wording come from their inline styles. Ignore their `<script type="text/x-dc">` blocks and treat `{{...}}` as places for real data.

The first design set is kept in `v1/` with its own README.

## Screens and where they go in the app

| File | Screen | Route |
| --- | --- | --- |
| `Main.dc.html` | Map home | `/map` |
| `MapVenue.dc.html` | Map with a venue sheet open | `/map` (pin tapped) |
| `Tonight.dc.html` | Tonight list | `/tonight` |
| `Event.dc.html` | Event page | `/event/[id]` |
| `Venue.dc.html`, `VenueNoData.dc.html` | Venue page, and its "not enough data" state | `/venue/[id]` |
| `ReportCrowd.dc.html` | Report crowd: choose a level | event page |
| `ReportSent`, `ReportTooSoon`, `ReportTooFar`, `ReportNoEvent`, `ReportNoPermission` | Report crowd results: sent, too soon, outside the venue, nothing on, no location permission | event page |
| `WebShare.dc.html` | Shared link | event page shared |
| `Artist.dc.html` | Artist page | `/artist/[id]` |
| `Inbox.dc.html` | Fan inbox | `/inbox` |
| `Profile.dc.html` | Profile and Spotify taste | `/profile` |
| `ArtistMe.dc.html`, `ArtistInbox.dc.html` | Artist's own view and inbox | not built yet |
| `OrgDashboard.dc.html` | Organizer dashboard | `/org/[venueId]` |
| `OrgEvent.dc.html`, `OrgLineup.dc.html` | Event builder and lineup | `/org/[venueId]/events` |
| `OrgLive.dc.html`, `OrgLiveUndo.dc.html` | Live stage, and its undo state | `/org/[venueId]/live` |
| `OrgClosed.dc.html` | Night closed | `/org/[venueId]/live` after closing |
| `Claim.dc.html`, `ClaimSent.dc.html` | Claim a venue, and claim sent | `/claim` |
| `AdminClaims.dc.html` | Review claims | `/admin/claims` |
| `RoleSwitch.dc.html` | Role switcher | header |
| `Demo.dc.html` | Demo controls | `/demo` |
| `ConceptA.dc.html`, `ConceptB.dc.html` | Earlier concept explorations | reference only |

## Rules when building from these

- Keep every behaviour, route and label the app has today (see `APP.md`). The designs change how things look, not what they do. If a screen shows something the app does not do, write it down and ask before building it.
- Pulse never scans tickets, checks people in or counts a door. If a screen shows "Verified", "Estimated", "est. inside", scans or check-in wording, use the crowd level and its source label instead (Venue says, Guests say, People going).
- Keep it accessible: 44 px touch targets, 4.5:1 text contrast, real buttons and links, labels on icon buttons.
