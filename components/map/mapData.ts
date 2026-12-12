import type { EventListItem, Level, MapVenue } from "@/lib/types";

export const BUCHAREST: [number, number] = [26.1, 44.4325]; // [lng, lat]
export const HEAT_WEIGHT: Record<Level, number> = { quiet: 0.25, warming: 0.5, busy: 0.75, packed: 1 };

// "Happening now" = a live signal (venue or guests) or someone on stage.
// MapVenue has no start time, and the browser clock is not the demo clock, so this is the closest honest test.
export const isHappeningNow = (v: MapVenue) => !!v.nowPlaying || v.source === "venue" || v.source === "guests" || v.source === "both";

// First listed event per venue, so a pin can open its event page.
export function eventByVenue(items: EventListItem[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const i of items) if (!m.has(i.venueId)) m.set(i.venueId, i.event.id);
  return m;
}

// Only venues with a level carry heat; "Not enough data yet" adds nothing.
export function heatGeoJson(venues: MapVenue[]) {
  return {
    type: "FeatureCollection" as const,
    features: venues
      .filter((v) => v.level)
      .map((v) => ({
        type: "Feature" as const,
        properties: { w: HEAT_WEIGHT[v.level!] },
        geometry: { type: "Point" as const, coordinates: [v.lng, v.lat] },
      })),
  };
}

// Venues within `meters` of v (flat-earth approximation, fine at city scale). Pins this close overlap at city zoom.
export function nearby(venues: MapVenue[], v: MapVenue, meters = 600): MapVenue[] {
  return venues.filter((o) => {
    if (o.venueId === v.venueId) return false;
    const dy = (o.lat - v.lat) * 111_320;
    const dx = (o.lng - v.lng) * 111_320 * Math.cos((v.lat * Math.PI) / 180);
    return Math.hypot(dx, dy) <= meters;
  });
}

// First listed event per venue with its details, for the venue sheet's event row.
export function eventItemByVenue(items: EventListItem[]): Map<string, EventListItem> {
  const m = new Map<string, EventListItem>();
  for (const i of items) if (!m.has(i.venueId)) m.set(i.venueId, i);
  return m;
}
