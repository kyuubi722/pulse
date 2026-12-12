import { describe, expect, it } from "vitest";
import { discoverQuery, sourceLabel } from "./labels";

describe("labels", () => {
  it("builds the discover query, skipping empty filters", () => {
    expect(discoverQuery({})).toBe("");
    expect(discoverQuery({ tag: "techno", entry: "free", maxMinAge: 18, q: " ab " })).toBe("tag=techno&entry=free&maxMinAge=18&q=ab");
    expect(discoverQuery({ maxMinAge: 0 })).toBe("maxMinAge=0");
  });
  it("labels every source", () => {
    expect(sourceLabel("both")).toBe("Venue says + Guests say");
    expect(sourceLabel(null)).toBe("");
  });
});

import { reportMessage } from "./labels";
describe("reportMessage", () => {
  it("has a clear message for every refusal reason", () => {
    const msgs = ["outside_venue", "too_soon", "no_event", undefined].map(reportMessage);
    expect(new Set(msgs).size).toBe(4);
    expect(reportMessage("too_soon")).toMatch(/already reported/);
  });
});

import { eventMeta, pinLabel } from "./labels";
describe("pin and sheet labels", () => {
  const base = { name: "Club Ritmo", level: "busy" as const, source: "guests" as const, trend: "flat" as const, lowConfidence: false };
  it("names the venue, level, source and trend", () => {
    expect(pinLabel(base)).toBe("Club Ritmo, Busy, Guests say");
    expect(pinLabel({ ...base, trend: "up" }, true)).toBe("Club Ritmo, Busy, Guests say, getting busier, selected");
    expect(pinLabel({ ...base, lowConfidence: true, trend: "down" })).toBe("Club Ritmo, Busy, sources disagree, getting quieter");
    expect(pinLabel({ ...base, level: null, source: null, trend: "up" })).toBe("Club Ritmo, Not enough data yet");
  });
  it("describes the event row", () => {
    expect(eventMeta({ entry: "ticketed", minAge: 16 }, 212)).toBe("Ticketed · 16+ · 212 going");
    expect(eventMeta({ entry: "free" }, 0)).toBe("Free · 0 going");
  });
});
