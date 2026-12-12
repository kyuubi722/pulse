// Usage: npx tsx seed/signals.ts   (after seed/load.ts)
// Scripted going taps, guest reports and venue statuses so the map is alive. The hero venue stays quiet (a few going taps, no status or reports). Everything is relative to now().
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import { bucharestDay } from "./shift";

export const HERO_VENUE = "v1";
const MIN = 60_000;

type Ev = { id: string; venueId: string; startsAt: string; endsAt: string };
export type Plan = { goingShare: number; status?: "quiet" | "busy" | "packed"; reports?: "quiet" | "busy" | "packed" };
// One plan per tonight event (sorted by id), so the map always shows: venue-only, low confidence, guests-only packed, no data,
// going-only, both agreeing, and guests-only busy. The hero venue is handled separately.
export const PLANS: Plan[] = [
  { goingShare: 0.9, status: "busy" }, // venue only
  { goingShare: 0.5, status: "packed", reports: "quiet" }, // venue and guests disagree by two levels: low confidence
  { goingShare: 0.5, reports: "packed" }, // guests only, packed
  { goingShare: 0 }, // no data at all: "Not enough data yet"
  { goingShare: 1.4 }, // going only, warming
  { goingShare: 1.3, status: "busy", reports: "busy" }, // both, agreeing
  { goingShare: 0.4, reports: "busy" }, // guests only, busy
];

export function planSignals(events: Ev[], capacity: Record<string, number>, nowMs: number, plans: Plan[] = PLANS) {
  const going: { event_id: string; user_id: string; at: string }[] = [];
  const statuses: { event_id: string; level: string; at: string; by_user: string }[] = [];
  const reports: { venue_id: string; user_id: string; level: string; at: string }[] = [];
  const today = bucharestDay(new Date(nowMs));
  let tonight = 0;
  for (const e of [...events].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))) {
    // tonight: starts today, or started earlier and is still running (so a clock after midnight still counts)
    const isTonight = bucharestDay(new Date(e.startsAt)) === today || (Date.parse(e.startsAt) <= nowMs && nowMs <= Date.parse(e.endsAt));
    // the hero venue only gets a few going taps, so it reads quiet until the demo adds reports
    const plan = e.venueId === HERO_VENUE ? { goingShare: 0.2 } : isTonight ? plans[tonight++ % plans.length] : { goingShare: 0.2 };
    // going share is of capacity after the 0.5 show rate, so 0.9 here lands near "busy" and 1.3 near "packed"
    const n = Math.round((capacity[e.venueId] ?? 100) * plan.goingShare * 0.6);
    for (let i = 0; i < n; i++) going.push({ event_id: e.id, user_id: `sim-${e.id}-${i}`, at: new Date(nowMs - (i % 600) * MIN).toISOString() });
    if (!isTonight || e.venueId === HERO_VENUE) continue;
    if (plan.status) statuses.push({ event_id: e.id, level: plan.status, at: new Date(nowMs - 10 * MIN).toISOString(), by_user: "sim" });
    if (plan.reports) for (let i = 0; i < 4; i++) reports.push({ venue_id: e.venueId, user_id: `sim-r-${e.id}-${i}`, level: plan.reports, at: new Date(nowMs - (5 + i * 7) * MIN).toISOString() });
  }
  return { going, statuses, reports };
}

export async function applySignals(plans: Plan[] = PLANS) {
  const db = serverDb();
  const must = <T>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data as T; };
  const events = must(await db.from("events").select("id, venue_id, starts_at, ends_at").eq("status", "open"))
    .map((e: { id: string; venue_id: string; starts_at: string; ends_at: string }) => ({ id: e.id, venueId: e.venue_id, startsAt: e.starts_at, endsAt: e.ends_at }));
  const venues = must(await db.from("venues").select("id, capacity")) as { id: string; capacity: number }[];
  const rows = planSignals(events, Object.fromEntries(venues.map((v) => [v.id, v.capacity])), now().getTime(), plans);
  // rerunnable: drop earlier scripted rows first
  must(await db.from("going").delete().like("user_id", "sim-%"));
  must(await db.from("reports").delete().like("user_id", "sim-%"));
  must(await db.from("venue_status").delete().eq("by_user", "sim"));
  if (rows.going.length) must(await db.from("going").insert(rows.going));
  if (rows.statuses.length) must(await db.from("venue_status").insert(rows.statuses));
  if (rows.reports.length) must(await db.from("reports").insert(rows.reports));
  console.log(`signals: ${rows.going.length} going, ${rows.statuses.length} statuses, ${rows.reports.length} reports`);
}

if (process.argv[1]?.endsWith("signals.ts")) {
  process.loadEnvFile(".env.local");
  applySignals().catch((e) => { console.error(e); process.exit(1); });
}
