import { describe, expect, it } from "vitest";
import { planSignals } from "./signals";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const ev = (id: string, venueId: string, day = "2026-12-12") => ({ id, venueId, startsAt: `${day}T22:00:00+02:00`, endsAt: `${day}T23:59:00+02:00` });
const cap = { v1: 500, v2: 300, v3: 300, v4: 300, v5: 300, v6: 300, v7: 300 };

describe("planSignals", () => {
  const events = [ev("e1", "v1"), ev("e2", "v2"), ev("e3", "v3"), ev("e4", "v4"), ev("e5", "v5"), ev("e6", "v7"), ev("e7", "v6"), ev("e8", "v2", "2026-12-14")];
  const out = planSignals(events, cap, NOW);
  it("keeps the hero venue quiet: a few going taps, no status or reports", () => {
    const heroGoing = out.going.filter((g) => g.event_id === "e1").length;
    expect(heroGoing).toBeGreaterThan(0);
    expect(heroGoing).toBeLessThan(500 * 0.25); // under the warming threshold after the show rate
    expect(out.statuses.some((s) => s.event_id === "e1")).toBe(false);
    expect(out.reports.some((r) => r.venue_id === "v1")).toBe(false);
  });
  it("covers venue-only, low confidence, guests-only, no data and both", () => {
    const statusOf = (id: string) => out.statuses.find((s) => s.event_id === id)?.level;
    const reportsOf = (v: string) => out.reports.filter((r) => r.venue_id === v).map((r) => r.level);
    expect([statusOf("e2"), reportsOf("v2")]).toEqual(["busy", []]); // venue only
    expect([statusOf("e3"), new Set(reportsOf("v3"))]).toEqual(["packed", new Set(["quiet"])]); // low confidence
    expect([statusOf("e4"), new Set(reportsOf("v4"))]).toEqual([undefined, new Set(["packed"])]); // guests only
    expect([statusOf("e5"), reportsOf("v5"), out.going.some((g) => g.event_id === "e5")]).toEqual([undefined, [], false]); // no data
    expect([statusOf("e7"), new Set(reportsOf("v6"))]).toEqual(["busy", new Set(["busy"])]); // both, agreeing
  });
  it("gives each reporting venue four distinct recent guests", () => {
    const v3 = out.reports.filter((r) => r.venue_id === "v3");
    expect(new Set(v3.map((r) => r.user_id)).size).toBe(4);
    expect(v3.every((r) => NOW - Date.parse(r.at) <= 45 * 60_000)).toBe(true);
  });
  it("adds going taps for later nights and no statuses or reports", () => {
    expect(out.going.some((g) => g.event_id === "e8")).toBe(true);
    expect(out.statuses.some((s) => s.event_id === "e8")).toBe(false);
  });
  it("uses only scripted user ids and has no future timestamps", () => {
    expect([...out.going, ...out.reports].every((r) => r.user_id.startsWith("sim-"))).toBe(true);
    expect([...out.going, ...out.statuses, ...out.reports].every((r) => Date.parse(r.at) <= NOW)).toBe(true);
  });
});

describe("planSignals after midnight", () => {
  it("treats an event that started yesterday and is still running as tonight", () => {
    const after = Date.parse("2026-12-13T00:30:00+02:00");
    const out = planSignals([{ ...ev("e2", "v2"), endsAt: "2026-12-13T04:00:00+02:00" }], cap, after, [{ goingShare: 0.5, status: "busy" }]);
    expect(out.statuses).toHaveLength(1);
  });
  it("uses the given plans", () => {
    expect(planSignals([ev("e2", "v2")], cap, NOW, [{ goingShare: 0 }])).toEqual({ going: [], statuses: [], reports: [] });
  });
});
