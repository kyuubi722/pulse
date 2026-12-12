import { describe, expect, it } from "vitest";
import { submittedLabel } from "./format";

describe("submittedLabel", () => {
  it("formats in Bucharest time", () => {
    expect(submittedLabel("2026-12-12T19:45:00Z")).toBe("Sat 12 Dec 21:45");
  });

  it("rolls over to the next day after midnight in Bucharest", () => {
    expect(submittedLabel("2026-12-12T22:30:00Z")).toBe("Sun 13 Dec 00:30");
  });

  it("returns an empty string for a bad date", () => {
    expect(submittedLabel("not a date")).toBe("");
  });
});
