import { describe, expect, it } from "vitest";
import type { DiscoverData } from "./discover";
import { buildVenuePage, buildVenueWeek } from "./venues";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const ev = (id: string, venueId: string, startsAt: string, status: "open" | "draft" = "open") =>
  ({ id, venueId, title: id, startsAt, endsAt: new Date(Date.parse(startsAt) + 5 * 3600e3).toISOString(), status, entry: "free" as const });

const data: DiscoverData = {
  venues: [
    { id: "v1", name: "Ritmo", lat: 44.43, lng: 26.1, capacity: 100, claimed: false },
    { id: "v2", name: "Quiet Bar", lat: 44.44, lng: 26.11, capacity: 100, claimed: false },
  ],
  artists: [{ id: "a1", name: "Rashid", tags: [] }],
  events: [
    ev("tonight", "v1", "2026-12-12T22:00:00+02:00"),
    ev("in3days", "v1", "2026-12-15T22:00:00+02:00"),
    ev("in9days", "v1", "2026-12-21T22:00:00+02:00"),
    ev("draft", "v1", "2026-12-13T22:00:00+02:00", "draft"),
    ev("other-venue", "v2", "2026-12-13T22:00:00+02:00"),
  ],
  sets: [{ id: "s1", eventId: "tonight", artistId: "a1", startsAt: "2026-12-12T23:00:00+02:00", endsAt: "2026-12-13T00:00:00+02:00", status: "live" }],
  going: [], statuses: [{ eventId: "tonight", level: "busy", at: NOW - 60e3 }], reports: [], taste: [],
};

describe("venue reads", () => {
  it("lists only this venue's open events in the next 7 days, soonest first", () => {
    expect(buildVenueWeek(data, "v1", NOW).map((i) => i.event.id)).toEqual(["tonight", "in3days"]);
  });
  it("takes level and source from the venue signal and lists the current lineup", () => {
    const p = buildVenuePage(data, "v1", NOW)!;
    expect(p.level).toBe("busy");
    expect(p.source).toBe("venue");
    expect(p.sets.map((s) => s.artistName)).toEqual(["Rashid"]);
  });
  it("a venue with no event today still gets a page with not-enough-data", () => {
    const p = buildVenuePage({ ...data, events: [] }, "v2", NOW)!;
    expect(p.notEnoughData).toBe(true);
    expect(p.event).toBeUndefined();
  });
  it("returns null for an unknown venue", () => expect(buildVenuePage(data, "nope", NOW)).toBeNull());
});
