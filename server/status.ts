// OWNER: dev4. The organizer's own one-tap level (Quiet, Busy, Packed) for an open event of their venue.
// Check hasRole(userId, venueId, ["owner","manager"]) from lib/auth.
import { hasRole } from "@/lib/auth";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import type { CrowdLevel, StatusResult } from "@/lib/types";

export function isCrowdLevel(value: unknown): value is CrowdLevel {
  return value === "quiet" || value === "busy" || value === "packed";
}

export async function setVenueStatus(userId: string, eventId: string, level: CrowdLevel): Promise<StatusResult> {
  if (!eventId || !isCrowdLevel(level)) {
    return { ok: false, reason: "event_not_open" };
  }

  const db = serverDb();
  const { data: evRow, error: evErr } = await db
    .from("events")
    .select("id, venue_id, status")
    .eq("id", eventId)
    .maybeSingle();
  if (evErr) throw new Error(`events: ${evErr.message}`);
  if (!evRow) {
    return { ok: false, reason: "event_not_open" };
  }

  const allowed = await hasRole(userId, evRow.venue_id as string, ["owner", "manager"]);
  if (!allowed) {
    return { ok: false, reason: "not_allowed" };
  }

  if (evRow.status !== "open") {
    return { ok: false, reason: "event_not_open" };
  }

  const { error: insErr } = await db.from("venue_status").insert({
    event_id: eventId,
    level,
    at: now().toISOString(),
    by_user: userId,
  });
  if (insErr) throw new Error(`venue_status: ${insErr.message}`);

  return { ok: true };
}
