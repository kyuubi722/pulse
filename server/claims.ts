// OWNER: dev5. Venue claims are reviewed by a person on the Pulse team. A claim stays pending, and grants nothing,
// until a reviewer approves it. Approval creates the owner row in venue_members and marks the venue claimed.
// If the venue is not listed, the claim carries a newVenue and approval first creates the venue.
import type { ClaimRequest, NewVenue } from "@/lib/types";

export type ClaimForm = Pick<ClaimRequest, "contactName" | "contactRole" | "contactEmail" | "contactPhone" | "evidenceUrl" | "note"> & {
  newVenue?: NewVenue;
};

export async function requestClaim(_userId: string, _venueId: string | null, _form: ClaimForm): Promise<{ ok: boolean; claimId: string }> {
  return { ok: true, claimId: "claim-1" };
}

export async function myClaim(_userId: string, _venueId: string): Promise<ClaimRequest | null> {
  return null;
}

// Reviewer only: check isAdmin(userId) from lib/auth.
export async function listClaims(_adminId: string, _status: ClaimRequest["status"] = "pending"): Promise<ClaimRequest[]> {
  return [];
}

export async function decideClaim(_adminId: string, _claimId: string, _decision: "approved" | "rejected", _reviewNote: string): Promise<{ ok: boolean }> {
  return { ok: true };
}
