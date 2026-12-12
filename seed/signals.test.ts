import { describe, expect, it } from "vitest";
import { planSignals } from "./signals";

const NOW = Date.parse("2026-12-12T23:30:00+02:00");
const ev = (id: string, venueId: string, day = "2026-12-12") => ({ id, venueId, startsAt: `${day}T22:00:00+02:00`, endsAt: `${day}T23:59:00+02:00` });
const cap = { v1: 500, v2: 300, v3: 300, v4: 300, v5: 300, v6: 300 };

describe("planSignals", () => {
  const events = [ev("e1", "v1"), ev("e2", "v2"), ev("e3", "v3"), ev("e4", "v4"), ev("e5", "v5"), ev("e6", "v6"), ev("e7", "v2", "2026-12-14")];
  const out = planSignals(events, cap, NOW);
  it("keeps the hero venue quiet: a few going taps, no status or reports", () => {
    const heroGoing = out.going.filter((g) => g.event_id === "e1").length;
    expect(heroGoing).toBeGreaterThan(0);
    expect(heroGoing).toBeLessThan(500 * 0.25); // under the warming threshold after the show rate
    expect(out.statuses.some((s) => s.event_id === "e1")).toBe(false);
    expect(out.reports.some((r) => r.venue_id === "v1")).toBe(false);
  });
  it("covers venue-only, guests-only and both sources", () => {
    expect(out.statuses.map((s) => s.event_id)).toContain("e2"); // venue-only
    expect(new Set(out.reports.map((r) => r.venue_id))).toContain("v3"); // guests-only
    expect(out.statuses.some((s) => s.event_id === "e4") && out.reports.some((r) => r.venue_id === "v4")).toBe(true); // both
  });
  it("gives each reporting venue four distinct recent guests", () => {
    const v3 = out.reports.filter((r) => r.venue_id === "v3");
    expect(new Set(v3.map((r) => r.user_id)).size).toBe(4);
    expect(v3.every((r) => NOW - Date.parse(r.at) <= 45 * 60_000)).toBe(true);
  });
  it("adds going taps for later nights and no statuses or reports", () => {
    expect(out.going.some((g) => g.event_id === "e7")).toBe(true);
    expect(out.statuses.some((s) => s.event_id === "e7")).toBe(false);
  });
  it("uses only scripted user ids and has no future timestamps", () => {
    expect([...out.going, ...out.reports].every((r) => r.user_id.startsWith("sim-"))).toBe(true);
    expect([...out.going, ...out.statuses, ...out.reports].every((r) => Date.parse(r.at) <= NOW)).toBe(true);
  });
});
