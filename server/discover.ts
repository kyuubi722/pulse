// OWNER: dev1. The single list of what is on: filter by date, genre tag, free or ticketed, minimum age, free-text query.
// With a userId, tasteMatches lists artists from that user's taste profile who play. Default date is tonight from now(). Sorted by start time. Fill level and source with venueSignal from lib/heat.
import type { Artist, DiscoverFilters, EventListItem, EventRow, SetRow, Venue } from "@/lib/types";
import { venueSignal, type Report, type VenueStatus } from "@/lib/heat";
import { normalizeName } from "@/lib/names";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";

export interface DiscoverData {
  venues: Venue[];
  artists: Artist[];
  events: EventRow[];
  sets: SetRow[];
  going: { eventId: string }[];
  statuses: (VenueStatus & { eventId: string })[];
  reports: (Report & { venueId: string })[];
  taste: string[]; // artist ids in the signed-in user's taste profile
}

// Pure: turns query-string values into filters; throws BadFilter with a message the route returns as a 400.
export class BadFilter extends Error {}
export function parseFilters(p: URLSearchParams): DiscoverFilters {
  const date = p.get("date");
  if (date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) throw new BadFilter("date must be YYYY-MM-DD");
  const age = p.get("maxMinAge");
  if (age !== null && (age.trim() === "" || !Number.isFinite(Number(age)) || Number(age) < 0)) throw new BadFilter("maxMinAge must be a non-negative number");
  const entry = p.get("entry");
  if (entry !== null && entry !== "free" && entry !== "ticketed") throw new BadFilter("entry must be free or ticketed");
  return { date: date ?? undefined, tag: p.get("tag") ?? undefined, entry: (entry as DiscoverFilters["entry"]) ?? undefined, maxMinAge: age !== null ? Number(age) : undefined, q: p.get("q") ?? undefined };
}

export const bucharestDay = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Europe/Bucharest" });

// Pure: all filtering, ordering and level logic, so tests need no database.
export function buildList(data: DiscoverData, f: DiscoverFilters, nowMs: number): EventListItem[] {
  const today = bucharestDay(new Date(nowMs));
  const day = f.date ?? today;
  const q = normalizeName(f.q ?? "");
  const artistById = new Map(data.artists.map((a) => [a.id, a]));
  const venueById = new Map(data.venues.map((v) => [v.id, v]));
  const taste = new Set(data.taste);

  const out: EventListItem[] = [];
  for (const event of data.events) {
    const venue = venueById.get(event.venueId);
    if (!venue || event.status !== "open") continue;
    const start = Date.parse(event.startsAt);
    const live = start <= nowMs && nowMs <= Date.parse(event.endsAt);
    // an event that began yesterday and is still running counts as today
    if (bucharestDay(event.startsAt) !== day && !(day === today && live)) continue;
    if (f.entry && event.entry !== f.entry) continue;
    if (f.maxMinAge !== undefined && (event.minAge ?? 0) > f.maxMinAge) continue;

    const sets = data.sets.filter((s) => s.eventId === event.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const lineup = sets.map((s) => artistById.get(s.artistId)).filter((a): a is Artist => !!a);
    if (f.tag && !lineup.some((a) => a.tags.includes(f.tag!))) continue;
    if (q && !normalizeName(venue.name).includes(q) && !lineup.some((a) => normalizeName(a.name).includes(q))) continue;

    const goingCount = data.going.filter((g) => g.eventId === event.id).length;
    const signal = venueSignal(
      {
        statuses: data.statuses.filter((s) => s.eventId === event.id),
        reports: data.reports.filter((r) => r.venueId === event.venueId),
        goingCount,
        capacity: venue.capacity,
        live,
      },
      nowMs,
    );
    const onStage = sets.find((s) => s.status === "live");
    out.push({
      event,
      venueId: venue.id,
      venueName: venue.name,
      headliners: lineup.slice(0, 3).map((a) => a.name),
      nowPlaying: onStage ? artistById.get(onStage.artistId)?.name : undefined,
      level: signal.level,
      source: signal.source,
      goingCount,
      tasteMatches: lineup.filter((a) => taste.has(a.id)).map((a) => a.name),
    });
  }
  return out.sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt) || a.event.id.localeCompare(b.event.id, "en", { numeric: true }));
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- untyped Supabase rows, mapped below
const ms = (t: string) => Date.parse(t);

export async function loadDiscoverData(userId?: string): Promise<DiscoverData> {
  const db = serverDb();
  const get = async (table: string, cols = "*", fn?: (q: any) => any): Promise<Row[]> => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const all: Row[] = [];
    for (let from = 0; ; from += 1000) { // Supabase caps a response at 1000 rows; page until a short page
      const base = db.from(table).select(cols);
      const { data, error } = await (fn ? fn(base) : base).range(from, from + 999);
      if (error) throw new Error(`${table}: ${error.message}`);
      all.push(...(data ?? []));
      if ((data?.length ?? 0) < 1000) return all;
    }
  };
  const sinceMs = now().getTime() - 3 * 60 * 60 * 1000; // heat windows are at most 2 h
  const since = new Date(sinceMs).toISOString();
  const [venues, artists, events, sets, going, statuses, reports, taste] = await Promise.all([
    get("venues"), get("artists"), get("events"), get("sets"), get("going", "event_id"),
    get("venue_status", "event_id, level, at", (q) => q.gte("at", since)),
    get("reports", "venue_id, user_id, level, at", (q) => q.gte("at", since)),
    userId ? get("taste", "artist_id", (q) => q.eq("user_id", userId)) : Promise.resolve([]),
  ]);
  return {
    venues: venues.map((v) => ({ id: v.id, name: v.name, lat: v.lat, lng: v.lng, capacity: v.capacity, address: v.address ?? undefined, googleMapsUrl: v.google_maps_url ?? undefined, claimed: v.claimed })),
    artists: artists.map((a) => ({ id: a.id, name: a.name, spotifyId: a.spotify_id ?? undefined, tags: a.tags, photoUrl: a.photo_url ?? undefined, pending: a.pending })),
    events: events.map((e) => ({ id: e.id, venueId: e.venue_id, title: e.title, startsAt: e.starts_at, endsAt: e.ends_at, status: e.status, entry: e.entry, minAge: e.min_age ?? undefined, ticketUrl: e.ticket_url ?? undefined, description: e.description ?? undefined })),
    sets: sets.map((s) => ({ id: s.id, eventId: s.event_id, artistId: s.artist_id, startsAt: s.starts_at, endsAt: s.ends_at, status: s.status })),
    going: going.map((g) => ({ eventId: g.event_id })),
    statuses: statuses.map((s) => ({ eventId: s.event_id, level: s.level, at: ms(s.at) })),
    reports: reports.map((r) => ({ venueId: r.venue_id, userId: r.user_id, level: r.level, at: ms(r.at) })),
    taste: taste.map((t) => t.artist_id),
  };
}

export async function listEvents(filters: DiscoverFilters, userId?: string): Promise<EventListItem[]> {
  return buildList(await loadDiscoverData(userId), filters, now().getTime());
}
