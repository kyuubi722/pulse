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
