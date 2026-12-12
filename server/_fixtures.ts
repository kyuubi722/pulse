// FROZEN. Stub data so every stream works from hour 0 without waiting on another dev.
// Real implementations replace the stub bodies in their owner's files, not this file.
import venues from "@/seed/venues.json";
import artists from "@/seed/artists.json";
import events from "@/seed/events.json";
import sets from "@/seed/sets.json";
import type { Artist, EventRow, MapVenue, SetRow, Venue } from "@/lib/types";

export const fxVenues = venues as Venue[];
export const fxArtists = artists as Artist[];
export const fxEvents = events as EventRow[];
export const fxSets = sets as SetRow[];

export const fxMapVenues: MapVenue[] = [
  { venueId: "v1", name: "Placeholder Venue 1", lat: 44.4325, lng: 26.1039, level: "busy", trend: "up", source: "both", lowConfidence: false, goingCount: 120, notEnoughData: false, nowPlaying: "Placeholder Artist 1", upNext: "Placeholder Artist 2" },
  { venueId: "v2", name: "Placeholder Venue 2", lat: 44.4378, lng: 26.0969, level: "warming", trend: "flat", source: "guests", lowConfidence: false, goingCount: 40, notEnoughData: false },
  { venueId: "v3", name: "Placeholder Venue 3", lat: 44.4268, lng: 26.1025, level: null, trend: "flat", source: null, lowConfidence: false, goingCount: 0, notEnoughData: true },
];
