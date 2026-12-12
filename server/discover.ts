// OWNER: dev1. The single list of what is on: filter by date, genre tag, free or ticketed, minimum age, free-text query.
// With a userId, tasteMatches lists artists from that user's taste profile who play. Default date is tonight from now(). Sorted by start time. Fill level and source with venueSignal from lib/heat.
import type { DiscoverFilters, EventListItem } from "@/lib/types";
import { fxArtists, fxEvents, fxSets, fxVenues } from "./_fixtures";

export async function listEvents(_filters: DiscoverFilters, _userId?: string): Promise<EventListItem[]> {
  return fxEvents.map((event) => {
    const venue = fxVenues.find((v) => v.id === event.venueId)!;
    const sets = fxSets.filter((s) => s.eventId === event.id);
    const names = sets.map((s) => fxArtists.find((a) => a.id === s.artistId)?.name ?? "");
    const live = sets.find((s) => s.status === "live");
    return {
      event,
      venueId: venue.id,
      venueName: venue.name,
      headliners: names.slice(0, 3),
      nowPlaying: live ? fxArtists.find((a) => a.id === live.artistId)?.name : undefined,
      level: "busy",
      source: "venue",
      goingCount: 120,
      tasteMatches: [],
    };
  });
}
