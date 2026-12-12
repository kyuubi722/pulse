// OWNER: dev4. Event builder, Open tonight, Now on stage. Write checks go through lib/auth hasRole.
import { hasRole } from "@/lib/auth";
import { serverDb } from "@/lib/supabase";
import type { EventRow, SetRow } from "@/lib/types";

export class ForbiddenError extends Error {}
export class BadEventError extends Error {}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateUpsertEvent(event: EventRow, sets: SetRow[]): { event: EventRow; sets: SetRow[] } {
  if (!event || typeof event !== "object") throw new BadEventError("event is required");
  if (typeof event.id !== "string" || !event.id.trim()) throw new BadEventError("event.id is required");
  if (typeof event.venueId !== "string" || !event.venueId.trim()) throw new BadEventError("event.venueId is required");
  if (typeof event.title !== "string" || !event.title.trim()) throw new BadEventError("event.title is required");

  const startsMs = Date.parse(event.startsAt);
  const endsMs = Date.parse(event.endsAt);
  if (Number.isNaN(startsMs) || Number.isNaN(endsMs) || endsMs <= startsMs) {
    throw new BadEventError("endsAt must be after startsAt");
  }

  if (event.status !== "draft" && event.status !== "open" && event.status !== "ended") {
    throw new BadEventError("invalid event status");
  }
  if (event.entry !== "free" && event.entry !== "ticketed") {
    throw new BadEventError("entry must be free or ticketed");
  }

  if (event.minAge !== undefined) {
    if (typeof event.minAge !== "number" || !Number.isInteger(event.minAge) || event.minAge < 0) {
      throw new BadEventError("minimum age must be a whole number");
    }
  }

  const ticketUrl = typeof event.ticketUrl === "string" ? event.ticketUrl.trim() : undefined;
  if (ticketUrl && !isValidHttpUrl(ticketUrl)) {
    throw new BadEventError("buy link must be an http or https URL");
  }

  if (!Array.isArray(sets)) throw new BadEventError("sets must be an array");
  const cleanSets: SetRow[] = sets.map((s, idx) => {
    if (!s || typeof s !== "object") throw new BadEventError(`set ${idx + 1} is invalid`);
    if (typeof s.id !== "string" || !s.id.trim()) throw new BadEventError(`set ${idx + 1} id is required`);
    if (typeof s.artistId !== "string" || !s.artistId.trim()) {
      throw new BadEventError(`set ${idx + 1} artistId is required`);
    }
    const sStart = Date.parse(s.startsAt);
    const sEnd = Date.parse(s.endsAt);
    if (Number.isNaN(sStart) || Number.isNaN(sEnd) || sEnd <= sStart) {
      throw new BadEventError(`set ${idx + 1} endsAt must be after startsAt`);
    }
    const status = s.status === "live" || s.status === "done" ? s.status : "scheduled";
    return {
      id: s.id.trim(),
      eventId: event.id.trim(),
      artistId: s.artistId.trim(),
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      status,
    };
  });

  const cleanEvent: EventRow = {
    id: event.id.trim(),
    venueId: event.venueId.trim(),
    title: event.title.trim(),
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    status: event.status,
    entry: event.entry,
    ...(event.minAge !== undefined ? { minAge: event.minAge } : {}),
    ...(ticketUrl ? { ticketUrl } : {}),
    ...(event.description?.trim() ? { description: event.description.trim() } : {}),
  };

  return { event: cleanEvent, sets: cleanSets };
}

export async function upsertEvent(userId: string, event: EventRow, sets: SetRow[]): Promise<EventRow> {
  const { event: cleanEvent, sets: cleanSets } = validateUpsertEvent(event, sets);

  const allowed = await hasRole(userId, cleanEvent.venueId, ["owner", "manager"]);
  if (!allowed) {
    throw new ForbiddenError("You do not have permission to edit events for this venue.");
  }

  const db = serverDb();
  const { error: eventErr } = await db.from("events").upsert(
    {
      id: cleanEvent.id,
      venue_id: cleanEvent.venueId,
      title: cleanEvent.title,
      starts_at: cleanEvent.startsAt,
      ends_at: cleanEvent.endsAt,
      status: cleanEvent.status,
      entry: cleanEvent.entry,
      min_age: cleanEvent.minAge ?? null,
      ticket_url: cleanEvent.ticketUrl ?? null,
      description: cleanEvent.description ?? null,
    },
    { onConflict: "id" },
  );
  if (eventErr) throw new Error(`events: ${eventErr.message}`);

  // Replace set list while keeping existing set IDs intact when unchanged so notifications FK stays valid.
  const { data: existingRows, error: listErr } = await db
    .from("sets")
    .select("id")
    .eq("event_id", cleanEvent.id);
  if (listErr) throw new Error(`sets: ${listErr.message}`);

  const nextIds = new Set(cleanSets.map((s) => s.id));
  const removedIds = ((existingRows ?? []) as { id: string }[])
    .map((r) => r.id)
    .filter((id) => !nextIds.has(id));

  if (removedIds.length > 0) {
    const { error: delErr } = await db.from("sets").delete().in("id", removedIds);
    if (delErr) throw new Error(`sets: ${delErr.message}`);
  }

  if (cleanSets.length > 0) {
    const { error: setsErr } = await db.from("sets").upsert(
      cleanSets.map((s) => ({
        id: s.id,
        event_id: cleanEvent.id,
        artist_id: s.artistId,
        starts_at: s.startsAt,
        ends_at: s.endsAt,
        status: s.status,
      })),
      { onConflict: "id" },
    );
    if (setsErr) throw new Error(`sets: ${setsErr.message}`);
  }

  return cleanEvent;
}

export async function setNowOnStage(_userId: string, _setId: string): Promise<void> {}
