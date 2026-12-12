import { beforeEach, describe, expect, it, vi } from "vitest";

const state = {
  eventRow: { id: "ev-1", venue_id: "v1", status: "open" } as {
    id: string;
    venue_id: string;
    status: string;
  } | null,
  allowed: true,
  inserted: [] as object[],
};

vi.mock("@/lib/auth", () => ({
  getUserId: async () => "u-org",
  hasRole: async () => state.allowed,
}));

vi.mock("@/lib/supabase", () => ({
  serverDb: () => ({
    from: (table: string) => {
      if (table === "events") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: state.eventRow, error: null }),
            }),
          }),
        };
      }
      if (table === "venue_status") {
        return {
          insert: async (row: object) => {
            state.inserted.push(row);
            return { error: null };
          },
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  }),
}));

import { POST as statusPost } from "@/app/api/status/route";
import { setNow } from "@/lib/time";
import { setVenueStatus } from "./status";

beforeEach(() => {
  setNow("2026-12-12T23:45:00+02:00");
  state.eventRow = { id: "ev-1", venue_id: "v1", status: "open" };
  state.allowed = true;
  state.inserted = [];
});

describe("setVenueStatus", () => {
  it("rejects users without owner/manager role", async () => {
    state.allowed = false;
    expect(await setVenueStatus("u1", "ev-1", "busy")).toEqual({ ok: false, reason: "not_allowed" });
    expect(state.inserted).toHaveLength(0);
  });

  it("requires an open event", async () => {
    state.eventRow = { id: "ev-1", venue_id: "v1", status: "draft" };
    expect(await setVenueStatus("u1", "ev-1", "quiet")).toEqual({ ok: false, reason: "event_not_open" });
    state.eventRow = null;
    expect(await setVenueStatus("u1", "ev-missing", "packed")).toEqual({ ok: false, reason: "event_not_open" });
  });

  it("inserts into venue_status using now() timestamp", async () => {
    expect(await setVenueStatus("u-org", "ev-1", "packed")).toEqual({ ok: true });
    expect(state.inserted).toEqual([
      {
        event_id: "ev-1",
        level: "packed",
        at: new Date("2026-12-12T23:45:00+02:00").toISOString(),
        by_user: "u-org",
      },
    ]);
  });
});

describe("POST /api/status", () => {
  const req = (body: unknown) =>
    new Request("http://x/api/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  it("returns 400 on bad payload, 403 on not_allowed, 409 on draft event, 200 on success", async () => {
    expect((await statusPost(req("{bad"))).status).toBe(400);
    expect((await statusPost(req({ eventId: "ev-1", level: "warming" }))).status).toBe(400);

    state.allowed = false;
    expect((await statusPost(req({ eventId: "ev-1", level: "busy" }))).status).toBe(403);

    state.allowed = true;
    state.eventRow = { id: "ev-1", venue_id: "v1", status: "draft" };
    expect((await statusPost(req({ eventId: "ev-1", level: "busy" }))).status).toBe(409);

    state.eventRow = { id: "ev-1", venue_id: "v1", status: "open" };
    expect((await statusPost(req({ eventId: "ev-1", level: "busy" }))).status).toBe(200);
  });
});
