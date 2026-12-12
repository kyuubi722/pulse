// OWNER: dev1. A guest taps how busy it is. Rules: inside ~150 m of the venue (skipped in DEMO_MODE),
// one report per user per venue per 30 minutes, only while an event is open at the venue. Store no coordinates.
import { DEMO_MODE } from "@/lib/config";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import type { CrowdLevel, ReportResult } from "@/lib/types";

export const GEOFENCE_M = 150;
export const REPORT_COOLDOWN_MS = 30 * 60 * 1000;
const LEVELS: CrowdLevel[] = ["quiet", "busy", "packed"];

export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

export async function submitReport(userId: string, venueId: string, level: CrowdLevel, lat: number, lng: number): Promise<ReportResult> {
  if (!LEVELS.includes(level)) return { ok: false, reason: "invalid_level" }; // trust boundary: the route passes the body through
  if (typeof userId !== "string" || typeof venueId !== "string" || !venueId) return { ok: false, reason: "no_event" };
  const db = serverDb();
  const nowD = now();
  const nowIso = nowD.toISOString();

  const { data: venue } = await db.from("venues").select("lat, lng").eq("id", venueId).maybeSingle();
  if (!venue) return { ok: false, reason: "no_event" };
  const { count } = await db.from("events").select("id", { count: "exact", head: true })
    .eq("venue_id", venueId).eq("status", "open").lte("starts_at", nowIso).gte("ends_at", nowIso);
  if (!count) return { ok: false, reason: "no_event" };

  if (!DEMO_MODE && !(haversineM(lat, lng, venue.lat, venue.lng) <= GEOFENCE_M)) return { ok: false, reason: "outside_venue" }; // NaN fails too

  const since = new Date(nowD.getTime() - REPORT_COOLDOWN_MS).toISOString();
  const { count: recent } = await db.from("reports").select("id", { count: "exact", head: true })
    .eq("venue_id", venueId).eq("user_id", userId).gte("at", since).lte("at", nowIso);
  if (recent) return { ok: false, reason: "too_soon" };

  const { error } = await db.from("reports").insert({ venue_id: venueId, user_id: userId, level, at: nowIso }); // no coordinates stored
  if (error) throw new Error(`reports: ${error.message}`);
  return { ok: true };
}
