import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ DEMO_MODE: false }));
vi.mock("@/lib/config", () => config);
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "pulse_uid" ? { value: "anon-non-member" } : undefined),
    set: () => {},
  }),
}));

const dbState = {
  memberRole: null as string | null,
};

vi.mock("@/lib/supabase", () => ({
  serverDb: () => ({
    from: (table: string) => {
      if (table === "venue_members") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: dbState.memberRole ? { role: dbState.memberRole } : null,
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      if (table === "events") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "e1", venue_id: "v1", status: "open" },
                error: null,
              }),
            }),
          }),
          upsert: async () => ({ error: null }),
        };
      }
      if (table === "sets") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "s1",
                  event_id: "e1",
                  artist_id: "a4",
                  starts_at: "2026-12-12T23:00:00+02:00",
                  ends_at: "2026-12-13T00:30:00+02:00",
                  status: "scheduled",
                },
                error: null,
              }),
            }),
          }),
          update: () => {
            const chain: Record<string, unknown> = {};
            for (const op of ["eq", "neq"]) chain[op] = () => chain;
            chain.then = (resolve: (v: { error: null }) => void) => resolve({ error: null });
            return chain;
          },
        };
      }
      if (table === "venue_status") {
        return { insert: async () => ({ error: null }) };
      }
      throw new Error(`unexpected table ${table}`);
    },
  }),
}));

import { POST as eventsPost } from "@/app/api/events/route";
import { POST as setsLivePost } from "@/app/api/sets/live/route";
import { POST as statusPost } from "@/app/api/status/route";

const req = (url: string, body: unknown) =>
  new Request(`http://127.0.0.1:3004${url}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const eventBody = {
  event: {
    id: "e1",
    venueId: "v1",
    title: "Trap Night",
    startsAt: "2026-12-12T22:00:00+02:00",
    endsAt: "2026-12-13T05:00:00+02:00",
    status: "open",
    entry: "free",
  },
  sets: [],
};

beforeEach(() => {
  config.DEMO_MODE = false;
  dbState.memberRole = null;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
});

describe("DEMO_MODE=false organizer permissions via real lib/auth", () => {
  it("returns 403 for a user without a venue_members row on /api/events, /api/sets/live, /api/status", async () => {
    expect((await eventsPost(req("/api/events", eventBody))).status).toBe(403);
    expect((await setsLivePost(req("/api/sets/live", { setId: "s1" }))).status).toBe(403);
    expect((await statusPost(req("/api/status", { eventId: "e1", level: "busy" }))).status).toBe(403);
  });

  it("returns 200 for an owner row on /api/events, /api/sets/live, /api/status", async () => {
    dbState.memberRole = "owner";
    expect((await eventsPost(req("/api/events", eventBody))).status).toBe(200);
    expect((await setsLivePost(req("/api/sets/live", { setId: "s1" }))).status).toBe(200);
    expect((await statusPost(req("/api/status", { eventId: "e1", level: "busy" }))).status).toBe(200);
  });
});
