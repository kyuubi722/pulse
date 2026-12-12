import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { venue: { lat: 44.4318, lng: 26.1013 } as null | { lat: number; lng: number }, openEvents: 1, recent: 0, inserted: [] as object[] };
vi.mock("@/lib/supabase", () => ({
  serverDb: () => ({
    from: (table: string) => {
      const b: Record<string, unknown> = {};
      for (const m of ["select", "eq", "lte", "gte"]) b[m] = () => b;
      b.maybeSingle = async () => ({ data: state.venue });
      b.insert = async (row: object) => (state.inserted.push(row), { error: null });
      b.then = (res: (v: unknown) => void) => res({ count: table === "events" ? state.openEvents : state.recent });
      return b;
    },
  }),
}));
const config = vi.hoisted(() => ({ DEMO_MODE: false }));
vi.mock("@/lib/config", () => config);

import { setNow } from "@/lib/time";
import { haversineM, submitReport } from "./reports";

const here: readonly [number, number] = [44.4318, 26.1013];
const far: readonly [number, number] = [44.4338, 26.1013]; // ~222 m north
const call = (c = here) => submitReport("u1", "v1", "busy", c[0], c[1]);

beforeEach(() => {
  setNow("2026-12-12T23:30:00+02:00");
  Object.assign(state, { venue: { lat: here[0], lng: here[1] }, openEvents: 1, recent: 0, inserted: [] });
  config.DEMO_MODE = false;
});

describe("haversineM", () => {
  it("is zero for the same point and about 111 km per degree of latitude", () => {
    expect(haversineM(1, 1, 1, 1)).toBe(0);
    expect(haversineM(44, 26, 45, 26)).toBeGreaterThan(111_000);
    expect(haversineM(44, 26, 45, 26)).toBeLessThan(111_400);
  });
});

describe("submitReport", () => {
  it("accepts a report inside the geofence and stores no coordinates", async () => {
    expect(await call()).toEqual({ ok: true });
    expect(Object.keys(state.inserted[0]).sort()).toEqual(["at", "level", "user_id", "venue_id"]);
  });
  it("rejects outside 150 m", async () => {
    expect(await call(far)).toEqual({ ok: false, reason: "outside_venue" });
    expect(state.inserted).toHaveLength(0);
  });
  it("skips the geofence in DEMO_MODE", async () => {
    config.DEMO_MODE = true;
    expect(await call(far)).toEqual({ ok: true });
  });
  it("rejects a second report within 30 minutes", async () => {
    state.recent = 1;
    expect(await call()).toEqual({ ok: false, reason: "too_soon" });
  });
  it("rejects when the venue has no open event, or does not exist", async () => {
    state.openEvents = 0;
    expect(await call()).toEqual({ ok: false, reason: "no_event" });
    Object.assign(state, { openEvents: 1, venue: null });
    expect(await call()).toEqual({ ok: false, reason: "no_event" });
  });
  it("rejects non-finite coordinates outside DEMO_MODE and an invalid level", async () => {
    expect(await submitReport("u1", "v1", "busy", NaN, NaN)).toEqual({ ok: false, reason: "outside_venue" });
  });
  it("returns invalid_level for an unknown or missing level, without touching the database", async () => {
    expect(await submitReport("u1", "v1", "crazy" as never, 0, 0)).toEqual({ ok: false, reason: "invalid_level" });
    expect(await submitReport("u1", "v1", undefined as never, 0, 0)).toEqual({ ok: false, reason: "invalid_level" });
    expect(state.inserted).toHaveLength(0);
  });
  it("returns no_event for a missing venue id", async () => {
    expect(await submitReport("u1", undefined as never, "busy", 0, 0)).toEqual({ ok: false, reason: "no_event" });
  });
});
