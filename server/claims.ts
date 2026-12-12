// OWNER: dev5. Venue claims are reviewed by a person on the Pulse team. A claim stays pending, and grants nothing,
// until a reviewer approves it. Approval creates the owner row in venue_members and marks the venue claimed.
// If the venue is not listed, the claim carries a newVenue and approval first creates the venue.
import { isAdmin } from "@/lib/auth";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import type { ClaimRequest, NewVenue } from "@/lib/types";

export type ClaimForm = Pick<
  ClaimRequest,
  "contactName" | "contactRole" | "contactEmail" | "contactPhone" | "evidenceUrl" | "note"
> & {
  newVenue?: NewVenue;
};

interface DbClaimRow {
  id: number | string;
  venue_id: string | null;
  user_id: string;
  new_venue_name: string | null;
  new_venue_address: string | null;
  new_venue_lat: number | null;
  new_venue_lng: number | null;
  contact_name: string;
  contact_role: string;
  contact_email: string;
  contact_phone: string | null;
  evidence_url: string;
  note: string | null;
  status: ClaimRequest["status"];
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
}

// In-memory fallback when local Supabase is not configured.
const memoryClaims: ClaimRequest[] = [];
let memorySeq = 1;

function mapRow(row: DbClaimRow): ClaimRequest {
  return {
    id: String(row.id),
    venueId: row.venue_id ?? undefined,
    newVenue:
      row.new_venue_name && row.new_venue_address
        ? {
            name: row.new_venue_name,
            address: row.new_venue_address,
            lat: row.new_venue_lat ?? undefined,
            lng: row.new_venue_lng ?? undefined,
          }
        : undefined,
    userId: row.user_id,
    contactName: row.contact_name,
    contactRole: row.contact_role,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone ?? undefined,
    evidenceUrl: row.evidence_url,
    note: row.note ?? undefined,
    status: row.status,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewNote: row.review_note ?? undefined,
    createdAt: row.created_at,
  };
}

function hasDb(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function requestClaim(
  userId: string,
  venueId: string | null,
  form: ClaimForm
): Promise<{ ok: boolean; claimId: string }> {
  const hasTarget = Boolean(venueId) || Boolean(form.newVenue?.name?.trim() && form.newVenue?.address?.trim());
  if (
    !userId ||
    !hasTarget ||
    !form.contactName?.trim() ||
    !form.contactRole?.trim() ||
    !form.contactEmail?.trim() ||
    !form.evidenceUrl?.trim()
  ) {
    return { ok: false, claimId: "" };
  }

  const createdAt = now().toISOString();

  if (!hasDb()) {
    const id = `claim-${memorySeq++}`;
    memoryClaims.unshift({
      id,
      venueId: venueId ?? undefined,
      newVenue: venueId ? undefined : form.newVenue,
      userId,
      contactName: form.contactName.trim(),
      contactRole: form.contactRole.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone?.trim() || undefined,
      evidenceUrl: form.evidenceUrl.trim(),
      note: form.note?.trim() || undefined,
      status: "pending",
      createdAt,
    });
    return { ok: true, claimId: id };
  }

  const { data, error } = await serverDb()
    .from("claims")
    .insert({
      venue_id: venueId,
      user_id: userId,
      new_venue_name: venueId ? null : form.newVenue?.name.trim() ?? null,
      new_venue_address: venueId ? null : form.newVenue?.address.trim() ?? null,
      new_venue_lat: venueId ? null : form.newVenue?.lat ?? null,
      new_venue_lng: venueId ? null : form.newVenue?.lng ?? null,
      contact_name: form.contactName.trim(),
      contact_role: form.contactRole.trim(),
      contact_email: form.contactEmail.trim(),
      contact_phone: form.contactPhone?.trim() || null,
      evidence_url: form.evidenceUrl.trim(),
      note: form.note?.trim() || null,
      status: "pending",
      created_at: createdAt,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, claimId: "" };
  return { ok: true, claimId: String(data.id) };
}

export async function myClaim(userId: string, venueId: string): Promise<ClaimRequest | null> {
  if (!userId) return null;

  if (!hasDb()) {
    const match = memoryClaims.find(
      (c) => c.userId === userId && (!venueId || c.venueId === venueId)
    );
    return match ?? null;
  }

  let query = serverDb()
    .from("claims")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (venueId) {
    query = query.eq("venue_id", venueId);
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;
  return mapRow(data as DbClaimRow);
}

// Reviewer only: check isAdmin(userId) from lib/auth.
export async function listClaims(
  adminId: string,
  status: ClaimRequest["status"] = "pending"
): Promise<ClaimRequest[]> {
  if (!(await isAdmin(adminId))) return [];

  if (!hasDb()) {
    return memoryClaims.filter((c) => c.status === status);
  }

  const { data, error } = await serverDb()
    .from("claims")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return (data as DbClaimRow[]).map(mapRow);
}

export async function decideClaim(
  adminId: string,
  claimId: string,
  decision: "approved" | "rejected",
  reviewNote: string
): Promise<{ ok: boolean }> {
  if (!(await isAdmin(adminId))) return { ok: false };
  if (decision !== "approved" && decision !== "rejected") return { ok: false };

  if (!hasDb()) {
    const claim = memoryClaims.find((c) => c.id === claimId);
    if (!claim) return { ok: false };
    claim.status = decision;
    claim.reviewedBy = adminId;
    claim.reviewNote = reviewNote;
    if (decision === "approved" && !claim.venueId && claim.newVenue) {
      claim.venueId = `v-${claim.id}`;
    }
    return { ok: true };
  }

  const db = serverDb();
  const { data: row, error: fetchErr } = await db
    .from("claims")
    .select("*")
    .eq("id", Number(claimId))
    .maybeSingle();

  if (fetchErr || !row) return { ok: false };
  const claim = mapRow(row as DbClaimRow);

  let resolvedVenueId = claim.venueId;
  if (decision === "approved") {
    if (!resolvedVenueId && claim.newVenue) {
      resolvedVenueId = `v-${claim.id}`;
      const { error: venueErr } = await db.from("venues").insert({
        id: resolvedVenueId,
        name: claim.newVenue.name,
        address: claim.newVenue.address,
        lat: claim.newVenue.lat ?? 44.4325,
        lng: claim.newVenue.lng ?? 26.1039,
        capacity: 300,
        claimed: true,
      });
      if (venueErr) return { ok: false };
    } else if (resolvedVenueId) {
      const { error: updateVenueErr } = await db
        .from("venues")
        .update({ claimed: true })
        .eq("id", resolvedVenueId);
      if (updateVenueErr) return { ok: false };
    }

    if (resolvedVenueId) {
      const { error: memberErr } = await db
        .from("venue_members")
        .upsert(
          { venue_id: resolvedVenueId, user_id: claim.userId, role: "owner" },
          { onConflict: "venue_id,user_id" }
        );
      if (memberErr) return { ok: false };
    }
  }

  const { error: claimErr } = await db
    .from("claims")
    .update({
      status: decision,
      reviewed_by: adminId,
      review_note: reviewNote,
      venue_id: resolvedVenueId ?? null,
    })
    .eq("id", Number(claimId));

  if (claimErr) return { ok: false };
  return { ok: true };
}

export function resetMemoryClaimsForTest() {
  memoryClaims.length = 0;
  memorySeq = 1;
}
