import { describe, expect, it } from "vitest";
import type { MapVenue } from "@/lib/types";
import { eventByVenue, heatGeoJson, isHappeningNow, nearby } from "./mapData";

const v = (o: Partial<MapVenue>): MapVenue => ({ venueId: "a", name: "A", lat: 1, lng: 2, level: null, trend: "flat", source: null, lowConfidence: false, goingCount: 0, notEnoughData: true, ...o });

describe("mapData", () => {
  it("counts live signals and on-stage as happening now, going-only as not", () => {
    expect(isHappeningNow(v({ level: "busy", source: "both" }))).toBe(true);
    expect(isHappeningNow(v({ level: "quiet", source: "going", nowPlaying: "X" }))).toBe(true);
    expect(isHappeningNow(v({ level: "quiet", source: "going" }))).toBe(false);
    expect(isHappeningNow(v({}))).toBe(false);
  });
  it("heat skips venues without a level and weights by level", () => {
    const g = heatGeoJson([v({ level: "packed" }), v({ level: null }), v({ level: "quiet" })]);
    expect(g.features.map((f) => f.properties.w)).toEqual([1, 0.25]);
    expect(g.features[0].geometry.coordinates).toEqual([2, 1]);
  });
  it("keeps the first event per venue", () => {
    const m = eventByVenue([{ venueId: "a", event: { id: "e1" } }, { venueId: "a", event: { id: "e2" } }] as never);
    expect(m.get("a")).toBe("e1");
  });
});

describe("nearby", () => {
  it("finds venues within the radius, not the venue itself", () => {
    const a = v({ venueId: "a", lat: 44.4352, lng: 26.101 });
    const b = v({ venueId: "b", lat: 44.4318, lng: 26.1013 }); // ~380 m
    const c = v({ venueId: "c", lat: 44.4355, lng: 26.1012 }); // ~40 m
    expect(nearby([a, b, c], a, 250).map((x) => x.venueId)).toEqual(["c"]);
    expect(nearby([a, b, c], a, 500).map((x) => x.venueId)).toEqual(["b", "c"]);
  });
});

import { eventItemByVenue } from "./mapData";
describe("eventItemByVenue", () => {
  it("keeps the first event item per venue", () => {
    const m = eventItemByVenue([{ venueId: "a", event: { id: "e1" } }, { venueId: "a", event: { id: "e2" } }, { venueId: "b", event: { id: "e3" } }] as never);
    expect(m.get("a")?.event.id).toBe("e1");
    expect(m.get("b")?.event.id).toBe("e3");
  });
});
