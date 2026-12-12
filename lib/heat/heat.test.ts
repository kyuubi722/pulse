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

describe("boundaries", () => {
  it("keeps a report at exactly 45 minutes and drops one just past it", () => {
    expect(guestLevel(reports(["busy", "busy", "busy"], 45), NOW)).toBe("busy");
    const late = reports(["busy", "busy", "busy"]).map((r) => ({ ...r, at: NOW - 45 * MIN - 1 }));
    expect(guestLevel(late, NOW)).toBeNull();
  });
  it("ignores reports and statuses dated in the future", () => {
    const future = reports(["packed", "packed", "packed"]).map((r) => ({ ...r, at: NOW + 1 }));
    expect(guestLevel(future, NOW)).toBeNull();
    expect(statusLevel([{ at: NOW + 1, level: "busy" }], NOW)).toBeNull();
  });
  it("takes the upper median when the vote count is even", () => {
    expect(guestLevel(reports(["quiet", "quiet", "busy", "busy"]), NOW)).toBe("busy");
  });
  it("keeps a status at exactly 2 hours", () => {
    expect(statusLevel([{ at: NOW - 120 * MIN, level: "busy" }], NOW)).toBe("busy");
  });
  it("switches going level exactly at the thresholds", () => {
    expect(goingLevel(49, 100)).toBe("quiet"); // 0.245
    expect(goingLevel(50, 100)).toBe("warming"); // 0.25
    expect(goingLevel(100, 100)).toBe("busy"); // 0.5
    expect(goingLevel(159, 100)).toBe("busy"); // 0.795
    expect(goingLevel(160, 100)).toBe("packed"); // 0.8
  });
  it("returns null for zero or negative capacity", () => {
    expect(goingLevel(50, 0)).toBeNull();
    expect(goingLevel(50, -1)).toBeNull();
  });
  it("flags low confidence only when venue and guests are two levels apart", () => {
    const busy = { ...{ statuses: [{ at: NOW, level: "busy" as const }], goingCount: 0, capacity: 100, live: true } };
    expect(venueSignal({ ...busy, reports: reports(["packed", "packed", "packed"]) }, NOW).lowConfidence).toBe(false);
    expect(venueSignal({ ...busy, reports: reports(["quiet", "quiet", "quiet"]) }, NOW).lowConfidence).toBe(true);
  });
  it("ignores stale status and reports when live, falling back to going", () => {
    const s = venueSignal({ statuses: [{ at: NOW - 3 * 60 * MIN, level: "packed" }], reports: reports(["packed", "packed", "packed"], 60), goingCount: 100, capacity: 100, live: true }, NOW);
    expect(s).toMatchObject({ level: "busy", source: "going" });
  });
});
