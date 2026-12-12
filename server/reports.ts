// OWNER: dev1. A guest taps how busy it is. Rules: inside ~150 m of the venue (skipped in DEMO_MODE),
// one report per user per venue per 30 minutes, only while an event is open at the venue. Store no coordinates.
import type { CrowdLevel, ReportResult } from "@/lib/types";

export async function submitReport(_userId: string, _venueId: string, _level: CrowdLevel, _lat: number, _lng: number): Promise<ReportResult> {
  return { ok: true };
}
