// OWNER: dev2. Event page and venue page data. Replace the fixtures with DB reads; level and source via venueSignal.
import type { EventPageData, VenuePageData } from "@/lib/types";
import { fxArtists, fxEvents, fxMapVenues, fxSets } from "./_fixtures";
import { venueSignal } from "@/lib/heat";
import { now } from "@/lib/time";
import { bucharestDay, buildList, loadDiscoverData } from "./discover";

export async function getVenuePage(venueId: string): Promise<VenuePageData | null> {
  const base = fxMapVenues.find((v) => v.venueId === venueId);
  if (!base) return null;
  const event = fxEvents.find((e) => e.venueId === venueId);
  const sets = fxSets
    .filter((s) => s.eventId === event?.id)
    .map((s) => ({ ...s, artistName: fxArtists.find((a) => a.id === s.artistId)?.name ?? "" }));
  return { ...base, event, sets };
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
