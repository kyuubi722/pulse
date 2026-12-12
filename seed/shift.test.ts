import { describe, expect, it } from "vitest";
import { dayShiftMs, shiftIso } from "./shift";

describe("seed date shift", () => {
  it("is zero on the seed day", () => expect(dayShiftMs("2026-12-12")).toBe(0));
  it("moves whole days", () => expect(dayShiftMs("2026-12-15")).toBe(3 * 86_400_000));
  it("keeps the Bucharest time of day and offset", () => {
    expect(shiftIso("2026-12-12T22:00:00+02:00", 86_400_000)).toBe("2026-12-13T22:00:00+02:00");
  });
  it("uses summer offset in summer", () => {
    expect(shiftIso("2026-12-12T22:00:00+02:00", 200 * 86_400_000)).toMatch(/\+03:00$/);
  });
});
