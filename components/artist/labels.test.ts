import { describe, expect, it } from "vitest";
import { genreLine, longestWord, tagLine, titleAtVenue } from "./labels";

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

describe("genreLine", () => {
  it("drops ro_urban, sentence-cases each tag and joins with a dot", () => {
    expect(genreLine(["ro_urban", "hip_hop", "trap"])).toBe("Hip hop · Trap");
    expect(genreLine(["ro_urban"])).toBe("");
  });
});

describe("titleAtVenue", () => {
  it("drops a trailing ' @ venue' only when it names this venue", () => {
    expect(titleAtVenue("Trap Night @ Club Ritmo", "Club Ritmo")).toBe("Trap Night");
    expect(titleAtVenue("Trap Night @ Turbina", "Club Ritmo")).toBe("Trap Night @ Turbina");
    expect(titleAtVenue("Minimal Hours", "Lac Verde")).toBe("Minimal Hours");
    expect(titleAtVenue(" @ Lac Verde", "Lac Verde")).toBe(" @ Lac Verde");
  });
});
