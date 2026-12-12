import { describe, expect, it } from "vitest";
import { distance, normalizeName } from "./names";

describe("normalizeName", () => {
  it("treats spacing, case, punctuation and accents as the same name", () => {
    const keys = ["Candy Boy", "candy-boy", "CandyBoy", "Çandy Boy"].map(normalizeName);
    expect(new Set(keys).size).toBe(1);
    expect(keys[0]).toBe("candyboy");
  });
});

describe("distance", () => {
  it("finds a one-letter typo", () => {
    expect(distance("candyboi", "candyboy")).toBe(1);
    expect(distance("candyboy", "candyboy")).toBe(0);
  });
});
