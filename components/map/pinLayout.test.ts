import { describe, expect, it } from "vitest";
import { labelledPins, type PinBox } from "./pinLayout";

const p = (id: string, x: number, y: number, rank = 0, full = 120): PinBox => ({ id, x, y, full, compact: 44, rank });

describe("labelledPins", () => {
  it("labels pins that do not touch", () => {
    expect([...labelledPins([p("a", 100, 100), p("b", 100, 200)])].sort()).toEqual(["a", "b"]);
  });
  it("gives the label to the higher rank and shrinks the other", () => {
    expect([...labelledPins([p("low", 100, 100, 1), p("high", 150, 110, 3)])]).toEqual(["high"]);
  });
  it("a compact pin still blocks a later label over it", () => {
    const s = labelledPins([p("a", 100, 100, 3), p("b", 160, 100, 2), p("c", 230, 100, 1)]);
    expect(s.has("a")).toBe(true);
    expect(s.has("b")).toBe(false);
    expect(s.has("c")).toBe(false);
  });
});
