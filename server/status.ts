// OWNER: dev4. The organizer's own one-tap level (Quiet, Busy, Packed) for an open event of their venue.
// Check hasRole(userId, venueId, ["owner","manager"]) from lib/auth.
import type { CrowdLevel, StatusResult } from "@/lib/types";

export async function setVenueStatus(_userId: string, _eventId: string, _level: CrowdLevel): Promise<StatusResult> {
  return { ok: true };
}
