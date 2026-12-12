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

## Skip what is no longer in scope

The screens were drawn before we dropped door scanning and check-in. Where a screen disagrees with `APP.md` and `RULES.md`, those two win. Do not build, port or link to any of these:

- `OrgScanner.dc.html` (door scanner). Pulse never scans at the door.
- The Check-in idea itself: no "check in" button, no "Verified" or "Checked in" state, no "already in" screen. `CheckInAlready.dc.html` is skipped. From the other three, take only the location-check look (too far, no permission, accepted) for Report crowd, where the guest taps Quiet, Busy or Packed.
- Any element that shows scans, entries, "est. inside", "Estimated" or "Verified". Replace it with the crowd level plus its source label (Venue says, Guests say or People going), or leave it out.
- On `OrgDashboard` and `OrgSummary`: scan counts and entries per interval. Keep only people going, followers notified and ticket-link clicks.
- `ConceptA`, `ConceptB`, `OrgSummary` and `ArtistHome` are alternatives or extras: do not build them.

If a screen mixes valid and removed elements, build the screen and leave the removed parts out.

## No screen for your task? Build it from the other screens

Some screens were never designed (listed below). Do not wait for the designers and do not invent a new style:

1. Find the closest existing screen for the same kind of thing (a list, a form, a card, a sheet, a toggle) and copy its layout, spacing, type sizes, colours, corner radii, button styles and wording tone.
2. Use the shared components in `components/ui/` and the variables in `styles/tokens.css`. No hard-coded colours or sizes.
3. Keep it mobile-first at 390 px wide, with touch targets of at least 44 px and real `<button>`, `<a>` and `<label>` elements.
4. Say in your PR which screens you based it on, so the designers can review later.

| To build | Base it on |
| --- | --- |
| Profile page with taste list and Follow buttons (dev3) | `ArtistPublic` header and Follow button, `ArtistInbox` list rows |
| Ticket info block on the event page (dev2) | the info rows and chips on `Venue` |
| For you toggle and Matches your taste badge (dev2) | the filter chips on `GoerList` |
| Ticket fields and artist picker in the event builder (dev4) | the form fields and rows on `OrgEvent` and `OrgSetTimes` |
| Claim form (dev5) | the form fields on `OrgEvent` |
| `/admin/claims` review queue (dev5) | list rows on `ArtistInbox`, buttons from `OrgStageUndo` |
| Demo controls page (dev5) | `RoleSwitch` for layout, plain buttons |
