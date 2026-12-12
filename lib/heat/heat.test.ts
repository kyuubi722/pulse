import { describe, expect, it } from "vitest";
import { goingLevel, guestLevel, statusLevel, venueSignal, type Report } from "./index";

const NOW = Date.parse("2026-12-12T23:00:00Z");
const MIN = 60 * 1000;
const reports = (levels: Report["level"][], ageMin = 0): Report[] =>
  levels.map((level, i) => ({ at: NOW - ageMin * MIN, userId: `u${i}`, level }));

describe("guestLevel", () => {
  it("needs three distinct users", () => {
    expect(guestLevel(reports(["busy", "busy"]), NOW)).toBeNull();
    expect(guestLevel(reports(["busy", "busy", "packed"]), NOW)).toBe("busy");
  });
  it("counts one vote per user, latest wins", () => {
    const r: Report[] = [
      { at: NOW - 10 * MIN, userId: "a", level: "quiet" },
      { at: NOW, userId: "a", level: "packed" },
      { at: NOW, userId: "b", level: "packed" },
      { at: NOW, userId: "c", level: "packed" },
    ];
    expect(guestLevel(r, NOW)).toBe("packed");
  });
  it("ignores reports older than 45 minutes", () => {
    expect(guestLevel(reports(["packed", "packed", "packed"], 46), NOW)).toBeNull();
  });
});

describe("statusLevel", () => {
  it("takes the latest fresh status and ignores stale ones", () => {
    expect(statusLevel([{ at: NOW - 30 * MIN, level: "quiet" }, { at: NOW - 5 * MIN, level: "busy" }], NOW)).toBe("busy");
    expect(statusLevel([{ at: NOW - 121 * MIN, level: "packed" }], NOW)).toBeNull();
  });
});

describe("goingLevel", () => {
  it("scales going by the assumed show rate", () => {
    expect(goingLevel(0, 100)).toBeNull();
    expect(goingLevel(20, 100)).toBe("quiet"); // 10 expected of 100
    expect(goingLevel(160, 100)).toBe("packed"); // 80 expected of 100
  });
});

describe("venueSignal", () => {
  const base = { statuses: [], reports: [], goingCount: 0, capacity: 100, live: true };
  it("shows not enough data with no signals", () => {
    expect(venueSignal(base, NOW).notEnoughData).toBe(true);
  });
  it("uses the going level before the event is live", () => {
    const s = venueSignal({ ...base, live: false, goingCount: 160, statuses: [{ at: NOW, level: "quiet" }] }, NOW);
    expect(s).toMatchObject({ level: "packed", source: "going" });
  });
  it("prefers the venue status and flags low confidence when guests disagree by two levels", () => {
    const s = venueSignal({ ...base, statuses: [{ at: NOW, level: "packed" }], reports: reports(["quiet", "quiet", "quiet"]) }, NOW);
    expect(s).toMatchObject({ level: "packed", source: "both", lowConfidence: true });
  });
  it("falls back to guests alone", () => {
    expect(venueSignal({ ...base, reports: reports(["busy", "busy", "busy"]) }, NOW)).toMatchObject({ level: "busy", source: "guests" });
  });
});
