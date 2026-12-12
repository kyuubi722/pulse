import { describe, expect, it } from "vitest";
import type { DiscoverData } from "./discover";
import { buildArtistGigs, buildFollowedTonight } from "./follows";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const venue = (id: string) => ({ id, name: `Venue ${id}`, lat: 44.43, lng: 26.1, capacity: 300, claimed: true });
const event = (id: string, venueId: string, startsAt: string, endsAt: string, status: "open" | "draft" = "open") =>
  ({ id, venueId, title: `Event ${id}`, startsAt, endsAt, status, entry: "free" as const });
const set = (id: string, eventId: string, artistId: string, startsAt: string, endsAt: string, status: "scheduled" | "live" | "done" = "scheduled") =>
  ({ id, eventId, artistId, startsAt, endsAt, status });

const data: DiscoverData = {
  venues: [venue("v1"), venue("v2"), venue("v3")],
  artists: [{ id: "a1", name: "Rava", tags: ["ro_urban"] }, { id: "a2", name: "Other", tags: [] }],
  events: [
    event("tonight", "v1", "2026-12-12T22:00:00+02:00", "2026-12-13T05:00:00+02:00"),
    event("later", "v2", "2026-12-19T22:00:00+02:00", "2026-12-20T05:00:00+02:00"),
    event("soon", "v3", "2026-12-14T22:00:00+02:00", "2026-12-15T05:00:00+02:00"),
    event("draft", "v3", "2026-12-16T22:00:00+02:00", "2026-12-17T05:00:00+02:00", "draft"),
    event("faraway", "v3", "2027-02-01T22:00:00+02:00", "2027-02-02T05:00:00+02:00"),
  ],
  sets: [
    set("s-done", "tonight", "a1", "2026-12-12T22:00:00+02:00", "2026-12-12T23:00:00+02:00", "done"),
    set("s-live", "tonight", "a1", "2026-12-12T23:00:00+02:00", "2026-12-13T00:30:00+02:00", "live"),
    set("s-other", "tonight", "a2", "2026-12-13T00:30:00+02:00", "2026-12-13T02:00:00+02:00"),
    set("s-later", "later", "a1", "2026-12-20T01:00:00+02:00", "2026-12-20T02:00:00+02:00"),
    set("s-soon", "soon", "a1", "2026-12-15T00:00:00+02:00", "2026-12-15T01:00:00+02:00"),
    set("s-draft", "draft", "a1", "2026-12-17T00:00:00+02:00", "2026-12-17T01:00:00+02:00"),
    set("s-far", "faraway", "a1", "2027-02-02T00:00:00+02:00", "2027-02-02T01:00:00+02:00"),
  ],
  going: [],
  statuses: [],
  reports: [],
  taste: [],
};

describe("buildArtistGigs", () => {
  it("tonight lists only this artist's sets that are not over yet", () => {
    const g = buildArtistGigs(data, "a1", NOW);
    expect(g.tonight.map((x) => x.set.id)).toEqual(["s-live"]);
    expect(g.tonight[0]).toMatchObject({ eventId: "tonight", venueName: "Venue v1" });
  });
  it("upcoming is soonest first, open events only, within the window", () => {
    expect(buildArtistGigs(data, "a1", NOW).upcoming.map((x) => x.set.id)).toEqual(["s-soon", "s-later"]);
  });
  it("an artist with no gigs gets two empty lists", () => {
    expect(buildArtistGigs(data, "nobody", NOW)).toEqual({ tonight: [], upcoming: [] });
  });
  it("after midnight the still-running event counts as tonight", () => {
    const g = buildArtistGigs(data, "a2", Date.parse("2026-12-13T01:00:00+02:00"));
    expect(g.tonight.map((x) => x.set.id)).toEqual(["s-other"]);
  });
});

describe("buildFollowedTonight", () => {
  it("lists only followed artists with a set tonight, live first", () => {
    const withMore: DiscoverData = { ...data, artists: [...data.artists, { id: "a3", name: "Third", tags: [] }], sets: [...data.sets, set("s-a3", "tonight", "a3", "2026-12-13T02:00:00+02:00", "2026-12-13T03:00:00+02:00")] };
    const out = buildFollowedTonight(withMore, ["a3", "a2", "a1", "a1"], NOW);
    expect(out.map((x) => [x.artistId, x.live])).toEqual([["a1", true], ["a2", false], ["a3", false]]);
    expect(out[0]).toMatchObject({ artistName: "Rava", eventId: "tonight", venueName: "Venue v1" });
  });
  it("prefers the artist's live set over an earlier one", () => {
    const twoSets: DiscoverData = { ...data, events: [...data.events, event("early", "v2", "2026-12-12T21:00:00+02:00", "2026-12-13T04:00:00+02:00")], sets: [...data.sets, set("s-early", "early", "a1", "2026-12-12T22:30:00+02:00", "2026-12-13T01:00:00+02:00")] };
    expect(buildFollowedTonight(twoSets, ["a1"], NOW)[0]).toMatchObject({ eventId: "tonight", live: true });
  });
  it("skips followed artists who are not playing tonight or whose set is over", () => {
    expect(buildFollowedTonight(data, ["nobody"], NOW)).toEqual([]);
    expect(buildFollowedTonight(data, ["a1"], Date.parse("2026-12-13T00:45:00+02:00"))).toEqual([]);
    expect(buildFollowedTonight(data, [], NOW)).toEqual([]);
  });
});
