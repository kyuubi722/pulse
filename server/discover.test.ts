import { describe, expect, it } from "vitest";
import { buildList, type DiscoverData } from "./discover";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const ev = (id: string, venueId: string, startsAt: string, extra = {}) => ({
  id, venueId, title: id, startsAt, endsAt: new Date(Date.parse(startsAt) + 7 * 3600e3).toISOString(), status: "open" as const, entry: "free" as const, ...extra,
});
const set = (id: string, eventId: string, artistId: string, startsAt: string, status: "scheduled" | "live" = "scheduled") =>
  ({ id, eventId, artistId, startsAt, endsAt: startsAt, status });

const data: DiscoverData = {
  venues: [
    { id: "v1", name: "Club Ritmo", lat: 0, lng: 0, capacity: 100, claimed: false },
    { id: "v2", name: "Depoul Nord", lat: 0, lng: 0, capacity: 100, claimed: false },
  ],
  artists: [
    { id: "a1", name: "CandyBoy", tags: ["ro_urban", "trap"] },
    { id: "a2", name: "Raresh", tags: ["techno"] },
  ],
  events: [
    ev("tonight-free", "v1", "2026-12-12T22:00:00+02:00", { minAge: 18 }),
    ev("tonight-paid", "v2", "2026-12-12T21:00:00+02:00", { entry: "ticketed", minAge: 21 }),
    ev("tomorrow", "v1", "2026-12-13T22:00:00+02:00"),
    ev("yesterday-running", "v2", "2026-12-11T20:00:00+02:00", { endsAt: "2026-12-12T04:00:00+02:00" }),
    ev("past-midnight-start", "v2", "2026-12-11T23:00:00+02:00", { endsAt: "2026-12-12T23:45:00+02:00" }),
    ev("draft", "v1", "2026-12-12T22:00:00+02:00", { status: "draft" }),
  ],
  sets: [
    set("s1", "tonight-free", "a1", "2026-12-12T23:00:00+02:00", "live"),
    set("s2", "tonight-paid", "a2", "2026-12-12T22:00:00+02:00"),
    set("s3", "tomorrow", "a2", "2026-12-13T23:00:00+02:00"),
  ],
  going: [{ eventId: "tonight-paid" }, { eventId: "tonight-paid" }],
  statuses: [{ eventId: "tonight-free", level: "busy", at: NOW - 60e3 }],
  reports: [],
  taste: ["a1"],
};
const ids = (f = {}, d = data) => buildList(d, f, NOW).map((i) => i.event.id);

describe("buildList", () => {
  it("defaults to tonight, sorted by start, skipping drafts, other days and ended events", () => {
    expect(ids()).toEqual(["past-midnight-start", "tonight-paid", "tonight-free"]);
  });
  it("filters by date", () => expect(ids({ date: "2026-12-13" })).toEqual(["tomorrow"]));
  it("filters by tag", () => expect(ids({ tag: "ro_urban" })).toEqual(["tonight-free"]));
  it("filters by entry", () => {
    expect(ids({ entry: "free" })).toEqual(["past-midnight-start", "tonight-free"]);
    expect(ids({ entry: "ticketed" })).toEqual(["tonight-paid"]);
  });
  it("filters by max minimum age, keeping events with no age", () => {
    expect(ids({ maxMinAge: 18 })).toEqual(["past-midnight-start", "tonight-free"]);
    expect(ids({ maxMinAge: 17 })).toEqual(["past-midnight-start"]);
  });
  it("searches venue and artist names ignoring case and spacing", () => {
    expect(ids({ q: "depoul" })).toEqual(["past-midnight-start", "tonight-paid"]);
    expect(ids({ q: "candy boy" })).toEqual(["tonight-free"]);
    expect(ids({ q: "nothing" })).toEqual([]);
  });
  it("fills now playing, level, source, going count and taste matches", () => {
    const [mid, paid, free] = buildList(data, {}, NOW);
    expect(free).toMatchObject({ nowPlaying: "CandyBoy", level: "busy", source: "venue", tasteMatches: ["CandyBoy"], headliners: ["CandyBoy"] });
    expect(paid).toMatchObject({ goingCount: 2, level: "quiet", source: "going", tasteMatches: [] });
    expect(mid.level).toBeNull();
  });
  it("leaves tasteMatches empty without a taste profile", () => {
    expect(buildList({ ...data, taste: [] }, {}, NOW).every((i) => i.tasteMatches.length === 0)).toBe(true);
  });
  it("does not use venue status before the event is live", () => {
    const early = Date.parse("2026-12-12T12:00:00+02:00");
    expect(buildList(data, {}, early).find((i) => i.event.id === "tonight-free")).toMatchObject({ level: null, source: null });
  });
});

import { BadFilter, parseFilters } from "./discover";
describe("parseFilters", () => {
  const f = (qs: string) => parseFilters(new URLSearchParams(qs));
  it("parses good values", () => {
    expect(f("date=2026-12-13&maxMinAge=18&entry=free&tag=techno&q=x")).toEqual({ date: "2026-12-13", maxMinAge: 18, entry: "free", tag: "techno", q: "x" });
    expect(f("")).toEqual({ date: undefined, maxMinAge: undefined, entry: undefined, tag: undefined, q: undefined });
  });
  it.each(["date=tomorrow", "date=2026-13-45", "date=2026-02-30", "maxMinAge=abc", "maxMinAge=", "maxMinAge=-1", "entry=both"])("rejects %s", (qs) => {
    expect(() => f(qs)).toThrow(BadFilter);
  });
});
