// OWNER: dev2. Event page and venue page data. Replace the fixtures with DB reads; level and source via venueSignal.
import type { EventPageData, VenuePageData } from "@/lib/types";
import { fxArtists, fxEvents, fxMapVenues, fxSets, fxVenues } from "./_fixtures";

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
  const event = fxEvents.find((e) => e.id === eventId);
  const venue = fxVenues.find((v) => v.id === event?.venueId);
  if (!event || !venue) return null;
  const sets = fxSets
    .filter((s) => s.eventId === eventId)
    .map((s) => ({ ...s, artistName: fxArtists.find((a) => a.id === s.artistId)?.name ?? "" }));
  return {
    event, venueId: venue.id, venueName: venue.name, headliners: sets.slice(0, 3).map((s) => s.artistName),
    nowPlaying: sets.find((s) => s.status === "live")?.artistName, level: "busy", source: "venue",
    goingCount: 120, tasteMatches: [], sets, lowConfidence: false, googleMapsUrl: venue.googleMapsUrl,
  };
}
