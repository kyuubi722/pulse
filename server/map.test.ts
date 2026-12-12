import { describe, expect, it } from "vitest";
import type { DiscoverData } from "./discover";
import { buildMapVenues } from "./map";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const MIN = 60e3;
const base: DiscoverData = {
  venues: [
    { id: "v1", name: "A", lat: 1, lng: 2, capacity: 100, claimed: false },
    { id: "v2", name: "B", lat: 3, lng: 4, capacity: 100, claimed: false },
    { id: "v3", name: "No event", lat: 5, lng: 6, capacity: 100, claimed: false },
  ],
  artists: [{ id: "a1", name: "One", tags: [] }, { id: "a2", name: "Two", tags: [] }],
  events: [
    { id: "e1", venueId: "v1", title: "t", startsAt: "2026-12-12T22:00:00+02:00", endsAt: "2026-12-13T05:00:00+02:00", status: "open", entry: "free" },
    { id: "e2", venueId: "v2", title: "t", startsAt: "2026-12-12T22:00:00+02:00", endsAt: "2026-12-13T05:00:00+02:00", status: "open", entry: "free" },
  ],
  sets: [
    { id: "s1", eventId: "e1", artistId: "a1", startsAt: "2026-12-12T23:00:00+02:00", endsAt: "2026-12-13T00:30:00+02:00", status: "live" },
    { id: "s2", eventId: "e1", artistId: "a2", startsAt: "2026-12-13T00:30:00+02:00", endsAt: "2026-12-13T02:00:00+02:00", status: "scheduled" },
  ],
  going: [],
  statuses: [{ eventId: "e1", level: "packed", at: NOW - 5 * MIN }],
  reports: ["u1", "u2", "u3"].map((userId) => ({ venueId: "v1", userId, level: "quiet" as const, at: NOW - 5 * MIN })),
  taste: [],
};

describe("buildMapVenues", () => {
  const pins = buildMapVenues(base, NOW);
  it("shows only venues with an open event tonight", () => expect(pins.map((p) => p.venueId)).toEqual(["v1", "v2"]));
  it("fills level, source, low confidence, now playing and up next", () => {
    expect(pins[0]).toMatchObject({ level: "packed", source: "both", lowConfidence: true, nowPlaying: "One", upNext: "Two" });
  });
  it("says not enough data with no signals", () => expect(pins[1]).toMatchObject({ level: null, notEnoughData: true, trend: "flat" }));
  it("trends up or down against the level 30 minutes ago, flat with no earlier level", () => {
    const at = (level: "quiet" | "busy" | "packed", ago: number) => ({ eventId: "e1", level, at: NOW - ago * MIN });
    const trend = (statuses: DiscoverData["statuses"]) => buildMapVenues({ ...base, statuses, reports: [] }, NOW)[0].trend;
    expect(trend([at("quiet", 40), at("busy", 5)])).toBe("up");
    expect(trend([at("packed", 40), at("quiet", 5)])).toBe("down");
    expect(trend([at("busy", 40), at("busy", 5)])).toBe("flat");
    expect(trend([at("busy", 5)])).toBe("flat");
  });
});
