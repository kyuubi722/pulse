import { describe, expect, it } from "vitest";
import { longestWord, tagLine } from "./labels";

describe("longestWord", () => {
  it("counts characters of the longest word, accents as one", () => {
    expect(longestWord("Robin and the Backstabbers")).toBe(12);
    expect(longestWord("Subcarpați")).toBe(10);
    expect(longestWord("  Rashid ")).toBe(6);
    expect(longestWord("")).toBe(1);
  });
});

describe("tagLine", () => {
  it("drops ro_urban and joins the rest", () => {
    expect(tagLine(["ro_urban", "hip_hop", "trap"])).toBe("hip hop / trap");
  });
});
