# Design handoff

Source: the "Pulse app design" canvas (https://claude.ai/artifact/Atix7dTHqPGtdiwUnWpfTg). Frames are 390 x 844 (phone) unless noted. Read only: designers change these files, devs never do.

Each `.dc.html` is one screen. The markup and inline styles are the design; ignore the `<script type="text/x-dc">` block and `{{holes}}` (the canvas runtime). Port the markup to React, keep the class names and values, turn text into props and repeated rows into data.

## Which screen goes to which dev

| File | Screen | Dev | Route |
| --- | --- | --- | --- |
| `Main.dc.html` | Map home | dev2 | `/map` |
| `GoerList.dc.html` | Alive now list | dev2 | `/tonight` |
| `Venue.dc.html` | Venue sheet | dev2 | `/venue/[id]`, event page |
| `VenueNoData.dc.html` | Venue, not enough data | dev2 | state of the above |
| `CheckIn.dc.html`, `CheckInOk`, `CheckInAlready`, `CheckInPermission` | Location check states | dev2 | Report crowd flow (see note) |
| `WebShare.dc.html` | Shared link, web | dev2 | event share page |
| `ArtistPublic.dc.html` | Artist page | dev3 | `/artist/[id]` |
| `ArtistInbox.dc.html` | Alerts inbox | dev3 | `/inbox` |
| `OrgEvent.dc.html` | Event builder | dev4 | `/org/[venueId]/events` |
| `OrgSetTimes.dc.html` | Edit set times | dev4 | `/org/[venueId]/events` |
| `OrgStageUndo.dc.html` | On stage + undo | dev4 | `/org/[venueId]/live` |
| `OrgDashboard.dc.html` | Live dashboard | dev4 | `/org/[venueId]` |
| `RoleSwitch.dc.html` | Role switcher | dev5 | header switcher |
| `RecapCard.dc.html`, `ArtistRecap.dc.html` | Recap card | dev5 | stretch only |
| `ConceptA`, `ConceptB`, `OrgSummary`, `ArtistHome` | Alternatives and extras | nobody | do not build |

dev5 also builds `styles/tokens.css` and `components/ui/` from the colours, type and spacing used across these files, and pushes them first.

## The design is older than the final scope: read this

The screens were drawn before we dropped door scanning and check-in. Where a screen disagrees with `APP.md` and `RULES.md`, those two win.

- `OrgScanner.dc.html` (door scanner): **do not build.** Pulse never scans at the door.
- Check-in screens: reuse only the location-check states for **Report crowd** (inside the venue, tap Quiet, Busy or Packed). It is not a check-in and has no "Verified" state.
- Words like "Verified", "Estimated" or "est. inside" become the crowd level plus its source label: Venue says, Guests say or People going.
- Counts on `OrgDashboard` and `OrgSummary` become demand counters: people going, followers notified, ticket-link clicks.

## Not designed yet (build with the shared components, keep the same look)

Profile page with the taste list and Follow buttons (dev3), ticket info block on the event page (dev2), ticket fields and the artist picker in the event builder (dev4), claim form and `/admin/claims` review queue (dev5), and the For you toggle (dev2).
