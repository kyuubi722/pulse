import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRow, SetRow } from "@/lib/types";

const dbState = {
  upsertedEvents: [] as object[],
  upsertedSets: [] as object[],
  deletedSetIds: [] as string[],
  existingSets: [] as { id: string }[],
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
        };
      }
      if (table === "sets") {
        return {
          select: () => ({
            eq: async () => ({ data: dbState.existingSets, error: null }),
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
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  }),
}));

import { POST as eventsPost } from "@/app/api/events/route";
import { BadEventError, ForbiddenError, upsertEvent, validateUpsertEvent } from "./events";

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

describe("POST /api/events", () => {
  const req = (body: unknown) =>
    new Request("http://x/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("returns 403 outside DEMO_MODE when user has no role", async () => {
    authState.allowed = false;
    const res = await eventsPost(req({ event: sampleEvent(), sets: sampleSets }));
    expect(res.status).toBe(403);
  });

  it("returns 400 on bad input and 200 on valid save", async () => {
    expect((await eventsPost(req("{bad json"))).status).toBe(400);
    expect((await eventsPost(req({ event: sampleEvent({ ticketUrl: "ftp://no" }), sets: sampleSets }))).status).toBe(400);
    expect((await eventsPost(req({ event: sampleEvent(), sets: sampleSets }))).status).toBe(200);
  });
});
