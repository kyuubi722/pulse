// OWNER: dev1. Venues with an open event tonight, their sets, going count, latest venue status and recent guest reports;
// venueSignal from lib/heat gives level, source and lowConfidence.
import { venueSignal } from "@/lib/heat";
import { now } from "@/lib/time";
import type { Level, MapVenue, Trend } from "@/lib/types";
import { buildList, loadDiscoverData, type DiscoverData } from "./discover";

const ORD: Record<Level, number> = { quiet: 0, warming: 1, busy: 2, packed: 3 };
const TREND_WINDOW_MS = 30 * 60 * 1000;

// Pure: one pin per venue that has an open event today; the live (or earliest) event decides.
export function buildMapVenues(data: DiscoverData, nowMs: number): MapVenue[] {
  const pins: MapVenue[] = [];
  const seen = new Set<string>();
  for (const item of buildList(data, {}, nowMs)) {
    if (seen.has(item.venueId)) continue;
    seen.add(item.venueId);
    const venue = data.venues.find((v) => v.id === item.venueId)!;
    const event = item.event;
    const live = Date.parse(event.startsAt) <= nowMs;
    const input = {
      statuses: data.statuses.filter((s) => s.eventId === event.id),
      reports: data.reports.filter((r) => r.venueId === venue.id),
      goingCount: item.goingCount,
      capacity: venue.capacity,
      live,
    };
    const signal = venueSignal(input, nowMs);
    const before = venueSignal(input, nowMs - TREND_WINDOW_MS);
    const trend: Trend = !signal.level || !before.level || signal.level === before.level ? "flat" : ORD[signal.level] > ORD[before.level] ? "up" : "down";
    const sets = data.sets.filter((s) => s.eventId === event.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const next = sets.find((s) => s.status === "scheduled" && Date.parse(s.startsAt) > nowMs);
    pins.push({
      venueId: venue.id,
      name: venue.name,
      lat: venue.lat,
      lng: venue.lng,
      level: signal.level,
      trend,
      source: signal.source,
      lowConfidence: signal.lowConfidence,
      goingCount: item.goingCount,
      notEnoughData: signal.notEnoughData,
      nowPlaying: item.nowPlaying,
      upNext: next ? data.artists.find((a) => a.id === next.artistId)?.name : undefined,
    });
  }
  return pins;
}

export async function getMapVenues(): Promise<MapVenue[]> {
  return buildMapVenues(await loadDiscoverData(), now().getTime());
}
