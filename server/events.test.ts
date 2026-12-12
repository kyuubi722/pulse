import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRow, SetRow } from "@/lib/types";

const dbState = {
  upsertedEvents: [] as object[],
  upsertedSets: [] as object[],
  deletedSetIds: [] as string[],
  existingSets: [] as { id: string }[],
  setRow: {
    id: "s2",
    event_id: "ev-1",
    artist_id: "a2",
    starts_at: "2026-12-12T23:30:00+02:00",
    ends_at: "2026-12-13T01:00:00+02:00",
    status: "scheduled",
  } as Record<string, unknown> | null,
  eventRowFull: {
    id: "ev-1",
    venue_id: "v1",
    title: "Friday Late",
    starts_at: "2026-12-12T22:00:00+02:00",
    ends_at: "2026-12-13T05:00:00+02:00",
    status: "open",
    entry: "ticketed",
    min_age: 18,
    ticket_url: "https://example.com/tickets",
    description: "All night",
  } as Record<string, unknown> | null,
  eventVenueRow: { venue_id: "v1" } as { venue_id: string } | null,
  sourceSetsFull: [
    {
      id: "s1",
      event_id: "ev-1",
      artist_id: "a1",
      starts_at: "2026-12-12T23:00:00+02:00",
      ends_at: "2026-12-13T01:00:00+02:00",
      status: "live",
    },
  ],
  setUpdates: [] as { patch: object; filters: Record<string, unknown> }[],
  eventUpdates: [] as { patch: object; filters: Record<string, unknown> }[],
  followerCount: 12,
};

const authState = { allowed: true };

vi.mock("@/lib/auth", () => ({
  getUserId: async () => "u-test",
  hasRole: async () => authState.allowed,
}));

vi.mock("@/lib/supabase", () => ({
  serverDb: () => ({
    from: (table: string) => {
      if (table === "events") {
        return {
          upsert: async (row: object) => {
            dbState.upsertedEvents.push(row);
            return { error: null };
          },
          select: (cols?: string) => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: cols === "*" ? dbState.eventRowFull : dbState.eventVenueRow,
                error: null,
              }),
            }),
          }),
          update: (patch: object) => ({
            eq: async (col: string, val: unknown) => {
              dbState.eventUpdates.push({ patch, filters: { [col]: val } });
              return { error: null };
            },
          }),
        };
      }
      if (table === "sets") {
        return {
          select: (cols?: string) => ({
            eq: () => {
              if (cols?.includes("artist_id")) {
                return { maybeSingle: async () => ({ data: dbState.setRow, error: null }) };
              }
              if (cols === "*") {
                return {
                  order: async () => ({ data: dbState.sourceSetsFull, error: null }),
                };
              }
              return Promise.resolve({ data: dbState.existingSets, error: null });
            },
          }),
          delete: () => ({
            in: async (_col: string, ids: string[]) => {
              dbState.deletedSetIds.push(...ids);
              return { error: null };
            },
          }),
          upsert: async (rows: object[]) => {
            dbState.upsertedSets.push(...rows);
            return { error: null };
          },
          update: (patch: object) => {
            const filters: Record<string, unknown> = {};
            const chain: Record<string, unknown> = {};
            for (const op of ["eq", "neq"]) {
              chain[op] = (col: string, val: unknown) => {
                filters[`${op}:${col}`] = val;
                return chain;
              };
            }
            chain.then = (resolve: (v: { error: null }) => void) => {
              dbState.setUpdates.push({ patch, filters });
              resolve({ error: null });
            };
            return chain;
          },
        };
      }
      if (table === "follows") {
        return {
          select: () => ({
            eq: async () => ({ count: dbState.followerCount, error: null }),
          }),
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  }),
}));

import { POST as eventsPost } from "@/app/api/events/route";
import { POST as closePost } from "@/app/api/events/close/route";
import { POST as duplicatePost } from "@/app/api/events/duplicate/route";
import { POST as setsLivePost } from "@/app/api/sets/live/route";
import { POST as setsTimePost } from "@/app/api/sets/time/route";
import { setNow } from "@/lib/time";
import {
  BadEventError,
  buildDashboardStats,
  closeEvent,
  duplicateEventNextWeek,
  ForbiddenError,
  pickActiveVenueEvent,
  setNowOnStage,
  updateSetTime,
  upsertEvent,
  validateUpsertEvent,
} from "./events";

const sampleEvent = (overrides: Partial<EventRow> = {}): EventRow => ({
  id: "ev-1",
  venueId: "v1",
  title: "Friday Late",
  startsAt: "2026-12-12T22:00:00+02:00",
  endsAt: "2026-12-13T05:00:00+02:00",
  status: "open",
  entry: "ticketed",
  minAge: 18,
  ticketUrl: "https://example.com/tickets",
  description: "All night",
  ...overrides,
});

const sampleSets: SetRow[] = [
  {
    id: "s1",
    eventId: "ev-1",
    artistId: "a1",
    startsAt: "2026-12-12T23:00:00+02:00",
    endsAt: "2026-12-13T01:00:00+02:00",
    status: "scheduled",
  },
];

beforeEach(() => {
  authState.allowed = true;
  dbState.upsertedEvents = [];
  dbState.upsertedSets = [];
  dbState.deletedSetIds = [];
  dbState.existingSets = [];
  dbState.setUpdates = [];
  dbState.eventUpdates = [];
  dbState.followerCount = 12;
  dbState.setRow = {
    id: "s2",
    event_id: "ev-1",
    artist_id: "a2",
    starts_at: "2026-12-12T23:30:00+02:00",
    ends_at: "2026-12-13T01:00:00+02:00",
    status: "scheduled",
  };
  dbState.eventVenueRow = { venue_id: "v1" };
});

describe("validateUpsertEvent", () => {
  it("validates whole-number minAge and http/https ticketUrl", () => {
    expect(() => validateUpsertEvent(sampleEvent({ minAge: 18.5 }), sampleSets)).toThrow(BadEventError);
    expect(() => validateUpsertEvent(sampleEvent({ minAge: -2 }), sampleSets)).toThrow(BadEventError);
    expect(() => validateUpsertEvent(sampleEvent({ ticketUrl: "javascript:alert(1)" }), sampleSets)).toThrow(BadEventError);
    expect(() => validateUpsertEvent(sampleEvent({ endsAt: "2026-12-12T21:00:00+02:00" }), sampleSets)).toThrow(BadEventError);
    expect(validateUpsertEvent(sampleEvent(), sampleSets).event.status).toBe("open");
  });
});

describe("upsertEvent", () => {
  it("throws ForbiddenError when user lacks owner/manager role", async () => {
    authState.allowed = false;
    await expect(upsertEvent("u1", sampleEvent(), sampleSets)).rejects.toThrow(ForbiddenError);
    expect(dbState.upsertedEvents).toHaveLength(0);
  });

  it("writes event and replaces removed sets", async () => {
    dbState.existingSets = [{ id: "old-s" }, { id: "s1" }];
    const saved = await upsertEvent("u1", sampleEvent(), sampleSets);
    expect(saved.id).toBe("ev-1");
    expect(dbState.upsertedEvents).toHaveLength(1);
    expect(dbState.deletedSetIds).toEqual(["old-s"]);
    expect(dbState.upsertedSets).toHaveLength(1);
  });
});

describe("setNowOnStage & updateSetTime", () => {
  it("marks previous live set done and target set live", async () => {
    await setNowOnStage("u1", "s2");
    expect(dbState.setUpdates).toEqual([
      {
        patch: { status: "done" },
        filters: { "eq:event_id": "ev-1", "eq:status": "live", "neq:id": "s2" },
      },
      {
        patch: { status: "live" },
        filters: { "eq:id": "s2" },
      },
    ]);
  });

  it("rejects unauthorized role on setNowOnStage", async () => {
    authState.allowed = false;
    await expect(setNowOnStage("u1", "s2")).rejects.toThrow(ForbiddenError);
  });

  it("updates one set time row and returns follower count", async () => {
    dbState.followerCount = 7;
    const res = await updateSetTime("u1", "s2", "2026-12-13T00:00:00+02:00", "2026-12-13T01:30:00+02:00");
    expect(res.followerCount).toBe(7);
    expect(res.set.startsAt).toBe("2026-12-13T00:00:00+02:00");
    expect(dbState.setUpdates).toHaveLength(1);
    expect(dbState.setUpdates[0].filters).toEqual({ "eq:id": "s2" });
  });

  it("picks tonight's live/soonest open event before future open events", () => {
    const tonight = sampleEvent({ id: "e1", startsAt: "2026-12-12T22:00:00+02:00", endsAt: "2026-12-13T05:00:00+02:00" });
    const future = sampleEvent({ id: "e15", startsAt: "2026-12-14T22:00:00+02:00", endsAt: "2026-12-15T05:00:00+02:00" });
    expect(pickActiveVenueEvent([future, tonight], Date.parse("2026-12-12T16:00:00+02:00"))?.id).toBe("e1");
    expect(pickActiveVenueEvent([future, tonight], Date.parse("2026-12-12T23:30:00+02:00"))?.id).toBe("e1");
  });

  it("computes dashboard counters, distinct followers to notify, and heat source", () => {
    const nowMs = Date.parse("2026-12-12T23:30:00+02:00");
    const stats = buildDashboardStats(
      {
        event: sampleEvent(),
        capacity: 500,
        goingCount: 120,
        followerUserIds: ["u1", "u2", "u1", "u3"],
        ticketClicks: 19,
        statuses: [{ level: "busy", at: nowMs - 60_000 }],
        reports: [],
      },
      nowMs,
    );
    expect(stats).toEqual({
      goingCount: 120,
      followersToNotify: 3,
      ticketClicks: 19,
      level: "busy",
      source: "venue",
      lowConfidence: false,
    });
  });
});

describe("API routes /api/events, /api/sets/live, /api/sets/time", () => {
  const req = (url: string, body: unknown) =>
    new Request(`http://x${url}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("returns 403 outside DEMO_MODE when user has no role", async () => {
    authState.allowed = false;
    expect((await eventsPost(req("/api/events", { event: sampleEvent(), sets: sampleSets }))).status).toBe(403);
    expect((await setsLivePost(req("/api/sets/live", { setId: "s2" }))).status).toBe(403);
    expect(
      (
        await setsTimePost(
          req("/api/sets/time", {
            setId: "s2",
            startsAt: "2026-12-13T00:00:00+02:00",
            endsAt: "2026-12-13T01:30:00+02:00",
          }),
        )
      ).status,
    ).toBe(403);
  });

  it("returns 400 on bad input and 200 on valid calls", async () => {
    expect((await eventsPost(req("/api/events", "{bad json"))).status).toBe(400);
    expect((await eventsPost(req("/api/events", { event: sampleEvent({ ticketUrl: "ftp://no" }), sets: sampleSets }))).status).toBe(400);
    expect((await eventsPost(req("/api/events", { event: sampleEvent(), sets: sampleSets }))).status).toBe(200);
    expect((await setsLivePost(req("/api/sets/live", "{}"))).status).toBe(400);
    expect((await setsLivePost(req("/api/sets/live", { setId: "s2" }))).status).toBe(200);
    expect((await setsTimePost(req("/api/sets/time", { setId: "s2", startsAt: "bad", endsAt: "bad" }))).status).toBe(400);
    const timeRes = await setsTimePost(
      req("/api/sets/time", {
        setId: "s2",
        startsAt: "2026-12-13T00:00:00+02:00",
        endsAt: "2026-12-13T01:30:00+02:00",
      }),
    );
    expect(timeRes.status).toBe(200);
    expect(await timeRes.json()).toMatchObject({ ok: true, followerCount: 12 });
  });

  it("duplicates an event as a draft a week later via duplicateEventNextWeek and /api/events/duplicate", async () => {
    setNow("2026-12-12T20:00:00+02:00");
    const dup = await duplicateEventNextWeek("u1", "ev-1");
    expect(dup.status).toBe("draft");
    expect(dup.startsAt).toBe("2026-12-19T22:00:00+02:00");
    expect(dbState.upsertedSets).toHaveLength(1);

    expect((await duplicatePost(req("/api/events/duplicate", "{}"))).status).toBe(400);
    authState.allowed = false;
    expect((await duplicatePost(req("/api/events/duplicate", { eventId: "ev-1" }))).status).toBe(403);
  });

  it("closes an event as ended via closeEvent and /api/events/close", async () => {
    const closed = await closeEvent("u1", "ev-1");
    expect(closed.status).toBe("ended");
    expect(dbState.eventUpdates).toEqual([{ patch: { status: "ended" }, filters: { id: "ev-1" } }]);

    expect((await closePost(req("/api/events/close", "{}"))).status).toBe(400);
    expect((await closePost(req("/api/events/close", { eventId: "ev-1" }))).status).toBe(200);
    authState.allowed = false;
    expect((await closePost(req("/api/events/close", { eventId: "ev-1" }))).status).toBe(403);
  });
});
