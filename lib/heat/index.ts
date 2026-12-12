import type { CrowdLevel, Level, Source } from "@/lib/types";

// The one place the heat constants live. Must match the "Heat system" section of the spec.
// Heat here is a buzz indicator from three sources, never a headcount.
export const HEAT = {
  reportWindowMs: 45 * 60 * 1000, // guest reports older than this are dropped
  minReports: 3, // distinct guests needed to show a guest level
  statusWindowMs: 2 * 60 * 60 * 1000, // a venue status older than this is ignored
  goingShowRate: 0.5, // ASSUMPTION: half of the people who tap Going actually show up
  levels: { warming: 0.25, busy: 0.5, packed: 0.8 }, // for the going level only
} as const;

export interface Report {
  at: number; // epoch ms
  userId: string;
  level: CrowdLevel;
}

export interface VenueStatus {
  at: number;
  level: CrowdLevel;
}

const ORDINAL: Record<Level, number> = { quiet: 0, warming: 1, busy: 2, packed: 3 };

// Median of recent guest reports, one vote per user (latest wins); null when too few.
export function guestLevel(reports: Report[], nowMs: number): CrowdLevel | null {
  const latest = new Map<string, Report>();
  for (const r of reports) {
    if (nowMs - r.at < 0 || nowMs - r.at > HEAT.reportWindowMs) continue;
    const prev = latest.get(r.userId);
    if (!prev || r.at > prev.at) latest.set(r.userId, r);
  }
  const votes = [...latest.values()].map((r) => ORDINAL[r.level]).sort((a, b) => a - b);
  if (votes.length < HEAT.minReports) return null;
  const mid = votes[Math.floor(votes.length / 2)];
  return mid >= 3 ? "packed" : mid >= 2 ? "busy" : "quiet";
}

// The venue's latest self-reported level, ignored once it is stale.
export function statusLevel(statuses: VenueStatus[], nowMs: number): CrowdLevel | null {
  const fresh = statuses.filter((s) => nowMs - s.at >= 0 && nowMs - s.at <= HEAT.statusWindowMs);
  if (fresh.length === 0) return null;
  return fresh.reduce((a, b) => (b.at > a.at ? b : a)).level;
}

// Pre-night level from how many people tapped Going, scaled by an assumed show rate.
export function goingLevel(goingCount: number, capacity: number): Level | null {
  if (goingCount <= 0 || capacity <= 0) return null;
  const share = (goingCount * HEAT.goingShowRate) / capacity;
  if (share >= HEAT.levels.packed) return "packed";
  if (share >= HEAT.levels.busy) return "busy";
  if (share >= HEAT.levels.warming) return "warming";
  return "quiet";
}

export interface VenueSignal {
  level: Level | null;
  source: Source | null;
  lowConfidence: boolean;
  notEnoughData: boolean;
}

// live = true while the event is under way; before it starts only the going level is used.
export function venueSignal(
  input: { statuses: VenueStatus[]; reports: Report[]; goingCount: number; capacity: number; live: boolean },
  nowMs: number,
): VenueSignal {
  const venue = input.live ? statusLevel(input.statuses, nowMs) : null;
  const guests = input.live ? guestLevel(input.reports, nowMs) : null;

  if (venue && guests) {
    const lowConfidence = Math.abs(ORDINAL[venue] - ORDINAL[guests]) >= 2;
    return { level: venue, source: "both", lowConfidence, notEnoughData: false };
  }
  if (venue) return { level: venue, source: "venue", lowConfidence: false, notEnoughData: false };
  if (guests) return { level: guests, source: "guests", lowConfidence: false, notEnoughData: false };

  const going = goingLevel(input.goingCount, input.capacity);
  if (going) return { level: going, source: "going", lowConfidence: false, notEnoughData: false };
  return { level: null, source: null, lowConfidence: false, notEnoughData: true };
}
