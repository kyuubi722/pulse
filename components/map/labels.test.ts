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
