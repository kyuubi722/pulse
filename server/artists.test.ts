import { describe, expect, it } from "vitest";
import { normalizeName } from "@/lib/names";
import { matchesKey } from "./artists";

const hit = (name: string, q: string) => matchesKey(normalizeName(name), normalizeName(q));

describe("matchesKey", () => {
  it("finds CandyBoy from spaced, hyphenated and one-typo queries", () => {
    for (const q of ["candy boy", "candy-boy", "candyboi", "CANDYBOY", "candy"]) expect(hit("CandyBoy", q)).toBe(true);
  });
  it("does not match unrelated names", () => expect(hit("CandyBoy", "raresh")).toBe(false));
  it("allows no typo for short names", () => {
    expect(hit("Rava", "rave")).toBe(false);
    expect(hit("Rava", "rav")).toBe(true);
  });
  it("rejects two typos", () => expect(hit("CandyBoy", "candyboo!x")).toBe(false));
});
