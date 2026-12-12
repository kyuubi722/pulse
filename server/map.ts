// OWNER: dev1. Replace the fixture with a query over venues with an open event tonight, their sets, going count,
// latest venue status and recent guest reports; call venueSignal from lib/heat for level, source, lowConfidence.
import type { MapVenue } from "@/lib/types";
import { fxMapVenues } from "./_fixtures";

export async function getMapVenues(): Promise<MapVenue[]> {
  return fxMapVenues;
}
