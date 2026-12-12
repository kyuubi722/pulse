import { describe, expect, it } from "vitest";
import type { SetRow } from "@/lib/types";
import { isGone, plan, type PlanInput } from "./plan";

const T = (hm: string, day = "12") => `2026-12-${day}T${hm}:00+02:00`;
const set = (id: string, artistId: string, startsAt: string, endsAt: string, status: SetRow["status"] = "scheduled", eventId = "e1"): SetRow => ({ id, eventId, artistId, startsAt, endsAt, status });
const base = (over: Partial<PlanInput> = {}): PlanInput => ({
  sets: [set("s1", "a1", T("23:00"), T("00:30", "13"))],
  events: [{ id: "e1", title: "Trap Night", venueId: "v1", status: "open" }, { id: "e2", title: "Draft Night", venueId: "v1", status: "draft" }],
  venueNames: new Map([["v1", "Club Ritmo"]]),
  artistNames: new Map([["a1", "Rashid"], ["a2", "Spike"]]),
  follows: [{ userId: "u1", artistId: "a1" }, { userId: "u2", artistId: "a1" }, { userId: "u3", artistId: "a2" }],
  prev: new Map(),
  nowMs: Date.parse(T("20:00")),
  ...over,
});
const kinds = (p: ReturnType<typeof plan>) => p.notifications.map((n) => `${n.kind}:${n.setId}:${n.userId}${n.refresh ? ":refresh" : ""}`);

describe("lineup_added", () => {
  it("first tick is a baseline: no lineup_added for sets that already exist", () => {
    const p = plan(base({ prev: null }));
    expect(kinds(p)).toEqual([]);
    expect([...p.snapshot.keys()]).toEqual(["s1"]);
  });
  it("a new set notifies every follower of that artist, and nobody else", () => {
    const p = plan(base());
    expect(kinds(p)).toEqual(["lineup_added:s1:u1", "lineup_added:s1:u2"]);
    expect(p.notifications[0]).toMatchObject({ eventId: "e1", body: "Rashid was added to Trap Night, on at 23:00." });
  });
  it("an unchanged set sends nothing; a changed time sends a refresh and marks starting_soon stale", () => {
    const first = plan(base());
    expect(kinds(plan(base({ prev: first.snapshot })))).toEqual([]);
    const moved = plan(base({ prev: first.snapshot, sets: [set("s1", "a1", T("23:30"), T("01:00", "13"))] }));
    expect(kinds(moved)).toEqual(["lineup_added:s1:u1:refresh", "lineup_added:s1:u2:refresh"]);
    expect(moved.notifications[0].body).toBe("Rashid's set at Club Ritmo changed: now 23:30 to 01:00.");
    expect(moved.staleStartingSoon).toEqual(["s1"]);
  });
  it("a changed end time alone refreshes lineup_added but keeps starting_soon", () => {
    const first = plan(base());
    const p = plan(base({ prev: first.snapshot, sets: [set("s1", "a1", T("23:00"), T("01:00", "13"))] }));
    expect(kinds(p)).toEqual(["lineup_added:s1:u1:refresh", "lineup_added:s1:u2:refresh"]);
    expect(p.staleStartingSoon).toEqual([]);
  });
  it("sets in draft events, done sets and finished sets are ignored until they become visible", () => {
    const hidden = [set("s2", "a2", T("23:00"), T("00:00", "13"), "scheduled", "e2"), set("s3", "a2", T("18:00"), T("19:00"), "scheduled"), set("s4", "a2", T("21:00"), T("23:00"), "done")];
    const p = plan(base({ sets: hidden }));
    expect(kinds(p)).toEqual([]);
    const opened = plan(base({ prev: p.snapshot, sets: hidden, events: [{ id: "e1", title: "Trap Night", venueId: "v1", status: "open" }, { id: "e2", title: "Draft Night", venueId: "v1", status: "open" }] }));
    expect(kinds(opened)).toEqual(["lineup_added:s2:u3"]);
  });
});

describe("starting_soon and on_stage", () => {
  const prev = plan(base()).snapshot;
  it("starting_soon from 60 minutes before until the start", () => {
    expect(kinds(plan(base({ prev, nowMs: Date.parse(T("21:59")) })))).toEqual([]);
    expect(kinds(plan(base({ prev, nowMs: Date.parse(T("22:00")) })))).toEqual(["starting_soon:s1:u1", "starting_soon:s1:u2"]);
    expect(plan(base({ prev, nowMs: Date.parse(T("22:30")) })).notifications[0].body).toBe("Rashid starts at 23:00 at Club Ritmo.");
    expect(kinds(plan(base({ prev, nowMs: Date.parse(T("23:00")) })))).toEqual([]);
  });
  it("on_stage while the set is live, never starting_soon for a live set", () => {
    const live = [set("s1", "a1", T("23:00"), T("00:30", "13"), "live")];
    expect(kinds(plan(base({ prev, sets: live, nowMs: Date.parse(T("22:30")) })))).toEqual(["on_stage:s1:u1", "on_stage:s1:u2"]);
  });
  it("an artist with no followers produces nothing", () => {
    expect(kinds(plan(base({ follows: [] })))).toEqual([]);
  });
});

describe("isGone", () => {
  it("404 and 410 delete the subscription; other errors do not", () => {
    expect(isGone({ statusCode: 404 })).toBe(true);
    expect(isGone({ statusCode: 410 })).toBe(true);
    for (const e of [{ statusCode: 500 }, { statusCode: 429 }, new Error("x"), null]) expect(isGone(e)).toBe(false);
  });
});
