// OWNER: dev2. Event page and venue page data. Replace the fixtures with DB reads; level and source via venueSignal.
import type { EventListItem, EventPageData, MapVenue, VenuePageData } from "@/lib/types";
import { venueSignal } from "@/lib/heat";
import { now } from "@/lib/time";
import { bucharestDay, buildList, loadDiscoverData, type DiscoverData } from "./discover";
import { buildMapVenues } from "./map";

const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_DAYS = 7;

// Pure: the venue's pin data (level and source from venueSignal via buildMapVenues) plus its current or next event.
export function buildVenuePage(data: DiscoverData, venueId: string, nowMs: number): VenuePageData | null {
  const venue = data.venues.find((v) => v.id === venueId);
  if (!venue) return null;
  const pin = buildMapVenues(data, nowMs).find((p) => p.venueId === venueId);
  const week = buildVenueWeek(data, venueId, nowMs);
  const event = week[0]?.event;
  const sets = data.sets
    .filter((s) => s.eventId === event?.id)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((s) => ({ ...s, artistName: data.artists.find((a) => a.id === s.artistId)?.name ?? "" }));
  const base: MapVenue = pin ?? { venueId, name: venue.name, lat: venue.lat, lng: venue.lng, level: null, trend: "flat", source: null, lowConfidence: false, goingCount: 0, notEnoughData: true };
  return { ...base, event, sets, googleMapsUrl: venue.googleMapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}` };
}

// Pure: this venue's open events for today and the next 6 days, soonest first, each once.
export function buildVenueWeek(data: DiscoverData, venueId: string, nowMs: number): EventListItem[] {
  const seen = new Set<string>();
  const out: EventListItem[] = [];
  for (let d = 0; d < WEEK_DAYS; d++) {
    for (const item of buildList(data, { date: bucharestDay(new Date(nowMs + d * DAY_MS)) }, nowMs)) {
      if (item.venueId === venueId && !seen.has(item.event.id)) { seen.add(item.event.id); out.push(item); }
    }
  }
  return out.sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt));
}

export async function getVenuePage(venueId: string): Promise<VenuePageData | null> {
  return buildVenuePage(await loadDiscoverData(), venueId, now().getTime());
}

export async function getVenueWeek(venueId: string): Promise<EventListItem[]> {
  return buildVenueWeek(await loadDiscoverData(), venueId, now().getTime());
}

export async function getEventPage(eventId: string): Promise<EventPageData | null> {
  const data = await loadDiscoverData();
  const nowMs = now().getTime();
  const ev = data.events.find((e) => e.id === eventId);
  if (!ev) return null;
  // buildList only shows open events on one day; the event's own day finds it, any other status is a 404
  const item = buildList(data, { date: bucharestDay(ev.startsAt) }, nowMs).find((i) => i.event.id === eventId);
  const venue = data.venues.find((v) => v.id === ev.venueId);
  if (!item || !venue) return null;
  const signal = venueSignal(
    {
      statuses: data.statuses.filter((s) => s.eventId === eventId),
      reports: data.reports.filter((r) => r.venueId === venue.id),
      goingCount: item.goingCount,
      capacity: venue.capacity,
      live: Date.parse(ev.startsAt) <= nowMs,
    },
    nowMs,
  );
  const sets = data.sets
    .filter((s) => s.eventId === eventId)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((s) => ({ ...s, artistName: data.artists.find((a) => a.id === s.artistId)?.name ?? "" }));
  return { ...item, sets, googleMapsUrl: venue.googleMapsUrl ?? `https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}`, lowConfidence: signal.lowConfidence };
}
