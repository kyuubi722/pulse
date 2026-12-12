import { describe, expect, it } from "vitest";
import { SCENARIOS } from "./scenarios";

describe("scenarios", () => {
  it("has named scenarios with distinct clocks and plans", () => {
    expect(Object.keys(SCENARIOS)).toEqual(["quiet-early", "peak-midnight", "last-call"]);
    expect(new Set(Object.values(SCENARIOS).map((s) => s.clock)).size).toBe(3);
    for (const s of Object.values(SCENARIOS)) expect(Number.isNaN(Date.parse(s.clock))).toBe(false);
  });
});
