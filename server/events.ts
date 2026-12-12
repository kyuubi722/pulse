// OWNER: dev4. Event builder, Open tonight, Now on stage. Write checks go through lib/auth hasRole.
import { buildDuplicateWeekPayload } from "@/components/org/eventForm";
import { hasRole } from "@/lib/auth";
import { venueSignal, type Report, type VenueStatus } from "@/lib/heat";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import type { CrowdLevel, EventRow, Level, SetRow, Source, Venue } from "@/lib/types";
import { fxArtists, fxEvents, fxSets, fxVenues } from "./_fixtures";

export class ForbiddenError extends Error {}
export class BadEventError extends Error {}

export interface LiveSetView extends SetRow {
  artistName: string;
  artistPending?: boolean;
}

export interface VenueLiveState {
  venue: Pick<Venue, "id" | "name" | "capacity">;
  event: EventRow | null;
  sets: LiveSetView[];
  currentVenueStatus: CrowdLevel | null;
}

export interface VenueDashboardData {
  venue: Pick<Venue, "id" | "name" | "capacity">;
  event: EventRow | null;
  events: EventRow[];
  sets: LiveSetView[];
  goingCount: number;
  followersToNotify: number;
  ticketClicks: number;
  level: Level | null;
  source: Source | null;
  lowConfidence: boolean;
}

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

async function getSetWithVenue(setId: string): Promise<{ set: SetRow; venueId: string }> {
  const db = serverDb();
  const { data: setRow, error: setErr } = await db
    .from("sets")
    .select("id, event_id, artist_id, starts_at, ends_at, status")
    .eq("id", setId)
    .maybeSingle();
  if (setErr) throw new Error(`sets: ${setErr.message}`);
  if (!setRow) throw new BadEventError("set not found");

  const { data: evRow, error: evErr } = await db
    .from("events")
    .select("venue_id")
    .eq("id", setRow.event_id as string)
    .maybeSingle();
  if (evErr) throw new Error(`events: ${evErr.message}`);
  if (!evRow) throw new BadEventError("event not found");

  return {
    set: {
      id: setRow.id as string,
      eventId: setRow.event_id as string,
      artistId: setRow.artist_id as string,
      startsAt: setRow.starts_at as string,
      endsAt: setRow.ends_at as string,
      status: setRow.status as SetRow["status"],
    },
    venueId: evRow.venue_id as string,
  };
}

export async function setNowOnStage(userId: string, setId: string): Promise<void> {
  if (typeof setId !== "string" || !setId.trim()) {
    throw new BadEventError("setId is required");
  }
  const { set, venueId } = await getSetWithVenue(setId.trim());
  const allowed = await hasRole(userId, venueId, ["owner", "manager"]);
  if (!allowed) {
    throw new ForbiddenError("You do not have permission to change stage status for this venue.");
  }

  const db = serverDb();
  const { error: doneErr } = await db
    .from("sets")
    .update({ status: "done" })
    .eq("event_id", set.eventId)
    .eq("status", "live")
    .neq("id", set.id);
  if (doneErr) throw new Error(`sets: ${doneErr.message}`);

  const { error: liveErr } = await db
    .from("sets")
    .update({ status: "live" })
    .eq("id", set.id);
  if (liveErr) throw new Error(`sets: ${liveErr.message}`);
}

export async function updateSetTime(
  userId: string,
  setId: string,
  startsAt: string,
  endsAt: string,
): Promise<{ set: SetRow; followerCount: number }> {
  if (typeof setId !== "string" || !setId.trim()) throw new BadEventError("setId is required");
  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(endsAt);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    throw new BadEventError("endsAt must be after startsAt");
  }

  const { set, venueId } = await getSetWithVenue(setId.trim());
  const allowed = await hasRole(userId, venueId, ["owner", "manager"]);
  if (!allowed) {
    throw new ForbiddenError("You do not have permission to edit set times for this venue.");
  }

  const db = serverDb();
  const { error: updErr } = await db
    .from("sets")
    .update({ starts_at: startsAt, ends_at: endsAt })
    .eq("id", set.id);
  if (updErr) throw new Error(`sets: ${updErr.message}`);

  const { count, error: followErr } = await db
    .from("follows")
    .select("user_id", { count: "exact", head: true })
    .eq("artist_id", set.artistId);
  if (followErr) throw new Error(`follows: ${followErr.message}`);

  return {
    set: { ...set, startsAt, endsAt },
    followerCount: count ?? 0,
  };
}

export function pickActiveVenueEvent(events: EventRow[], nowMs: number): EventRow | null {
  if (events.length === 0) return null;
  const open = events.filter((e) => e.status === "open");
  const liveNow = open
    .filter((e) => Date.parse(e.startsAt) <= nowMs && nowMs <= Date.parse(e.endsAt))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  if (liveNow[0]) return liveNow[0];

  const upcomingOpen = open
    .filter((e) => Date.parse(e.endsAt) >= nowMs)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  if (upcomingOpen[0]) return upcomingOpen[0];

  const latestOpen = [...open].sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  if (latestOpen[0]) return latestOpen[0];

  return [...events].sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0] ?? null;
}

export async function getVenueLiveState(venueId: string): Promise<VenueLiveState | null> {
  const nowMs = now().getTime();
  try {
    const db = serverDb();
    const { data: vRow, error: vErr } = await db
      .from("venues")
      .select("id, name, capacity")
      .eq("id", venueId)
      .maybeSingle();
    if (!vErr && vRow) {
      const { data: evRows } = await db
        .from("events")
        .select("*")
        .eq("venue_id", venueId);
      const mappedEvents: EventRow[] = ((evRows ?? []) as Record<string, unknown>[]).map((picked) => ({
        id: picked.id as string,
        venueId: picked.venue_id as string,
        title: picked.title as string,
        startsAt: picked.starts_at as string,
        endsAt: picked.ends_at as string,
        status: picked.status as EventRow["status"],
        entry: picked.entry as EventRow["entry"],
        minAge: (picked.min_age as number | null) ?? undefined,
        ticketUrl: (picked.ticket_url as string | null) ?? undefined,
        description: (picked.description as string | null) ?? undefined,
      }));
      const event = pickActiveVenueEvent(mappedEvents, nowMs);

      let sets: LiveSetView[] = [];
      let currentVenueStatus: CrowdLevel | null = null;
      if (event) {
        const [{ data: sRows }, { data: aRows }, { data: stRows }] = await Promise.all([
          db.from("sets").select("*").eq("event_id", event.id).order("starts_at", { ascending: true }),
          db.from("artists").select("id, name"),
          db
            .from("venue_status")
            .select("level")
            .eq("event_id", event.id)
            .order("at", { ascending: false })
            .limit(1),
        ]);
        const artistNameById = new Map(((aRows ?? []) as { id: string; name: string }[]).map((a) => [a.id, a.name]));
        sets = ((sRows ?? []) as Record<string, unknown>[]).map((s) => ({
          id: s.id as string,
          eventId: s.event_id as string,
          artistId: s.artist_id as string,
          startsAt: s.starts_at as string,
          endsAt: s.ends_at as string,
          status: s.status as SetRow["status"],
          artistName: artistNameById.get(s.artist_id as string) ?? "Unknown artist",
        }));
        const latestLevel = ((stRows ?? []) as { level: CrowdLevel }[])[0]?.level;
        if (latestLevel) currentVenueStatus = latestLevel;
      }
      return {
        venue: { id: vRow.id as string, name: vRow.name as string, capacity: vRow.capacity as number },
        event,
        sets,
        currentVenueStatus,
      };
    }
  } catch {
    // Fall through to fixtures when local Supabase is offline.
  }

  const fxVenue = fxVenues.find((v) => v.id === venueId);
  if (!fxVenue) return null;
  const event = pickActiveVenueEvent(
    fxEvents.filter((e) => e.venueId === venueId),
    nowMs,
  );
  const artistNameById = new Map(fxArtists.map((a) => [a.id, a.name]));
  const sets: LiveSetView[] = event
    ? fxSets
        .filter((s) => s.eventId === event.id)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map((s) => ({ ...s, artistName: artistNameById.get(s.artistId) ?? "Unknown artist" }))
    : [];
  return {
    venue: { id: fxVenue.id, name: fxVenue.name, capacity: fxVenue.capacity },
    event,
    sets,
    currentVenueStatus: null,
  };
}

export function buildDashboardStats(
  input: {
    event: EventRow | null;
    capacity: number;
    goingCount: number;
    followerUserIds: string[];
    ticketClicks: number;
    statuses: VenueStatus[];
    reports: Report[];
  },
  nowMs: number,
): Pick<VenueDashboardData, "goingCount" | "followersToNotify" | "ticketClicks" | "level" | "source" | "lowConfidence"> {
  if (!input.event) {
    return {
      goingCount: 0,
      followersToNotify: 0,
      ticketClicks: 0,
      level: null,
      source: null,
      lowConfidence: false,
    };
  }
  const live = Date.parse(input.event.startsAt) <= nowMs && nowMs <= Date.parse(input.event.endsAt);
  const sig = venueSignal(
    {
      statuses: input.statuses,
      reports: input.reports,
      goingCount: input.goingCount,
      capacity: input.capacity,
      live,
    },
    nowMs,
  );
  return {
    goingCount: input.goingCount,
    followersToNotify: new Set(input.followerUserIds).size,
    ticketClicks: input.ticketClicks,
    level: sig.level,
    source: sig.source,
    lowConfidence: sig.lowConfidence,
  };
}

function mapEventRow(row: Record<string, unknown>): EventRow {
  return {
    id: row.id as string,
    venueId: row.venue_id as string,
    title: row.title as string,
    startsAt: row.starts_at as string,
    endsAt: row.ends_at as string,
    status: row.status as EventRow["status"],
    entry: row.entry as EventRow["entry"],
    minAge: (row.min_age as number | null) ?? undefined,
    ticketUrl: (row.ticket_url as string | null) ?? undefined,
    description: (row.description as string | null) ?? undefined,
  };
}

export async function getVenueDashboard(venueId: string): Promise<VenueDashboardData | null> {
  const nowMs = now().getTime();
  try {
    const db = serverDb();
    const { data: vRow, error: vErr } = await db
      .from("venues")
      .select("id, name, capacity")
      .eq("id", venueId)
      .maybeSingle();
    if (!vErr && vRow) {
      const { data: evRows } = await db
        .from("events")
        .select("*")
        .eq("venue_id", venueId)
        .order("starts_at", { ascending: true });
      const events = ((evRows ?? []) as Record<string, unknown>[]).map(mapEventRow);
      const event = pickActiveVenueEvent(events, nowMs);
      const venue = { id: vRow.id as string, name: vRow.name as string, capacity: vRow.capacity as number };

      if (!event) {
        return {
          venue,
          event: null,
          events,
          sets: [],
          ...buildDashboardStats(
            { event: null, capacity: venue.capacity, goingCount: 0, followerUserIds: [], ticketClicks: 0, statuses: [], reports: [] },
            nowMs,
          ),
        };
      }

      const sinceIso = new Date(nowMs - 3 * 60 * 60 * 1000).toISOString();
      const [{ data: sRows }, { data: aRows }, goingRes, clicksRes, statusRes, reportRes] = await Promise.all([
        db.from("sets").select("*").eq("event_id", event.id).order("starts_at", { ascending: true }),
        db.from("artists").select("id, name"),
        db.from("going").select("user_id", { count: "exact", head: true }).eq("event_id", event.id),
        db.from("ticket_clicks").select("id", { count: "exact", head: true }).eq("event_id", event.id),
        db.from("venue_status").select("level, at").eq("event_id", event.id).gte("at", sinceIso),
        db.from("reports").select("user_id, level, at").eq("venue_id", venueId).gte("at", sinceIso),
      ]);

      const artistNameById = new Map(((aRows ?? []) as { id: string; name: string }[]).map((a) => [a.id, a.name]));
      const sets: LiveSetView[] = ((sRows ?? []) as Record<string, unknown>[]).map((s) => ({
        id: s.id as string,
        eventId: s.event_id as string,
        artistId: s.artist_id as string,
        startsAt: s.starts_at as string,
        endsAt: s.ends_at as string,
        status: s.status as SetRow["status"],
        artistName: artistNameById.get(s.artist_id as string) ?? "Unknown artist",
      }));

      const artistIds = [...new Set(sets.map((s) => s.artistId))];
      const { data: followRows } = artistIds.length
        ? await db.from("follows").select("user_id").in("artist_id", artistIds)
        : { data: [] };

      const statuses: VenueStatus[] = ((statusRes.data ?? []) as { level: CrowdLevel; at: string }[]).map((s) => ({
        level: s.level,
        at: Date.parse(s.at),
      }));
      const reports: Report[] = ((reportRes.data ?? []) as { user_id: string; level: CrowdLevel; at: string }[]).map(
        (r) => ({ userId: r.user_id, level: r.level, at: Date.parse(r.at) }),
      );

      return {
        venue,
        event,
        events,
        sets,
        ...buildDashboardStats(
          {
            event,
            capacity: venue.capacity,
            goingCount: goingRes.count ?? 0,
            followerUserIds: ((followRows ?? []) as { user_id: string }[]).map((f) => f.user_id),
            ticketClicks: clicksRes.count ?? 0,
            statuses,
            reports,
          },
          nowMs,
        ),
      };
    }
  } catch {
    // Fall through to fixtures when local Supabase is offline.
  }

  const fxVenue = fxVenues.find((v) => v.id === venueId);
  if (!fxVenue) return null;
  const events = fxEvents
    .filter((e) => e.venueId === venueId)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const event = pickActiveVenueEvent(events, nowMs);
  const artistNameById = new Map(fxArtists.map((a) => [a.id, a.name]));
  const sets: LiveSetView[] = event
    ? fxSets
        .filter((s) => s.eventId === event.id)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map((s) => ({ ...s, artistName: artistNameById.get(s.artistId) ?? "Unknown artist" }))
    : [];
  return {
    venue: { id: fxVenue.id, name: fxVenue.name, capacity: fxVenue.capacity },
    event,
    events,
    sets,
    ...buildDashboardStats(
      { event, capacity: fxVenue.capacity, goingCount: 0, followerUserIds: [], ticketClicks: 0, statuses: [], reports: [] },
      nowMs,
    ),
  };
}

export async function getEventForEdit(
  venueId: string,
  eventId: string,
): Promise<{ event: EventRow; sets: LiveSetView[] } | null> {
  try {
    const db = serverDb();
    const { data: evRow, error: evErr } = await db
      .from("events")
      .select("*")
      .eq("id", eventId)
      .eq("venue_id", venueId)
      .maybeSingle();
    if (!evErr && evRow) {
      const [{ data: sRows }, { data: aRows }] = await Promise.all([
        db.from("sets").select("*").eq("event_id", eventId).order("starts_at", { ascending: true }),
        db.from("artists").select("id, name, pending"),
      ]);
      const artistById = new Map(
        ((aRows ?? []) as { id: string; name: string; pending?: boolean }[]).map((a) => [a.id, a]),
      );
      const sets: LiveSetView[] = ((sRows ?? []) as Record<string, unknown>[]).map((s) => {
        const artist = artistById.get(s.artist_id as string);
        return {
          id: s.id as string,
          eventId: s.event_id as string,
          artistId: s.artist_id as string,
          startsAt: s.starts_at as string,
          endsAt: s.ends_at as string,
          status: s.status as SetRow["status"],
          artistName: artist?.name ?? "Unknown artist",
          artistPending: Boolean(artist?.pending),
        };
      });
      return { event: mapEventRow(evRow as Record<string, unknown>), sets };
    }
  } catch {
    // Fall through to fixtures when local Supabase is offline.
  }

  const event = fxEvents.find((e) => e.id === eventId && e.venueId === venueId);
  if (!event) return null;
  const artistById = new Map(fxArtists.map((a) => [a.id, a]));
  const sets: LiveSetView[] = fxSets
    .filter((s) => s.eventId === event.id)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((s) => {
      const artist = artistById.get(s.artistId);
      return {
        ...s,
        artistName: artist?.name ?? "Unknown artist",
        artistPending: Boolean(artist?.pending),
      };
    });
  return { event, sets };
}

export async function duplicateEventNextWeek(userId: string, sourceEventId: string): Promise<EventRow> {
  if (typeof sourceEventId !== "string" || !sourceEventId.trim()) {
    throw new BadEventError("eventId is required");
  }

  const db = serverDb();
  const { data: evRow, error: evErr } = await db
    .from("events")
    .select("*")
    .eq("id", sourceEventId.trim())
    .maybeSingle();
  if (evErr) throw new Error(`events: ${evErr.message}`);
  if (!evRow) throw new BadEventError("event not found");

  const sourceEvent = mapEventRow(evRow as Record<string, unknown>);
  const allowed = await hasRole(userId, sourceEvent.venueId, ["owner", "manager"]);
  if (!allowed) {
    throw new ForbiddenError("You do not have permission to duplicate events for this venue.");
  }

  const { data: sRows, error: sErr } = await db
    .from("sets")
    .select("*")
    .eq("event_id", sourceEvent.id)
    .order("starts_at", { ascending: true });
  if (sErr) throw new Error(`sets: ${sErr.message}`);

  const sourceSets: SetRow[] = ((sRows ?? []) as Record<string, unknown>[]).map((s) => ({
    id: s.id as string,
    eventId: s.event_id as string,
    artistId: s.artist_id as string,
    startsAt: s.starts_at as string,
    endsAt: s.ends_at as string,
    status: s.status as SetRow["status"],
  }));

  const newEventId = `ev-${sourceEvent.venueId}-${now().getTime().toString(36)}`;
  const { event, sets } = buildDuplicateWeekPayload(sourceEvent, sourceSets, newEventId);
  return upsertEvent(userId, event, sets);
}

export async function closeEvent(userId: string, eventId: string): Promise<EventRow> {
  if (typeof eventId !== "string" || !eventId.trim()) {
    throw new BadEventError("eventId is required");
  }
  const db = serverDb();
  const { data: evRow, error: evErr } = await db
    .from("events")
    .select("*")
    .eq("id", eventId.trim())
    .maybeSingle();
  if (evErr) throw new Error(`events: ${evErr.message}`);
  if (!evRow) throw new BadEventError("event not found");

  const ev = mapEventRow(evRow as Record<string, unknown>);
  const allowed = await hasRole(userId, ev.venueId, ["owner", "manager"]);
  if (!allowed) {
    throw new ForbiddenError("You do not have permission to close this event.");
  }

  const { error: updErr } = await db
    .from("events")
    .update({ status: "ended" })
    .eq("id", ev.id);
  if (updErr) throw new Error(`events: ${updErr.message}`);

  return { ...ev, status: "ended" };
}
