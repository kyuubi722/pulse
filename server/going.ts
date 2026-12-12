// OWNER: dev2. Toggle "I'm going" for an event; returns the new state and count. Also logs a ticket-link click.
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import type { GoingResult } from "@/lib/types";

// Only an open event that has not ended can be joined.
export const canGo = (e: { status: string; ends_at: string }, nowMs: number) => e.status === "open" && Date.parse(e.ends_at) > nowMs;

async function count(eventId: string): Promise<number> {
  const { count: n } = await serverDb().from("going").select("event_id", { count: "exact", head: true }).eq("event_id", eventId);
  return n ?? 0;
}

export async function setGoing(userId: string, eventId: string, going: boolean): Promise<GoingResult> {
  if (typeof userId !== "string" || typeof eventId !== "string" || !eventId) return { ok: false, going: false, goingCount: 0 };
  const db = serverDb();
  const { data: ev } = await db.from("events").select("status, ends_at").eq("id", eventId).maybeSingle();
  if (!ev || !canGo(ev, now().getTime())) return { ok: false, going: false, goingCount: ev ? await count(eventId) : 0 };
  const { error } = going
    ? await db.from("going").upsert({ event_id: eventId, user_id: userId }, { onConflict: "event_id,user_id", ignoreDuplicates: true })
    : await db.from("going").delete().eq("event_id", eventId).eq("user_id", userId);
  if (error) throw new Error(`going: ${error.message}`);
  return { ok: true, going, goingCount: await count(eventId) };
}

// Current state for the toggle when the page opens.
export async function getGoing(userId: string, eventId: string): Promise<{ going: boolean; goingCount: number }> {
  const { data } = await serverDb().from("going").select("event_id").eq("event_id", eventId).eq("user_id", userId).maybeSingle();
  return { going: !!data, goingCount: await count(eventId) };
}

export async function logTicketClick(userId: string | null, eventId: string): Promise<void> {
  if (typeof eventId !== "string" || !eventId) return;
  const { error } = await serverDb().from("ticket_clicks").insert({ event_id: eventId, user_id: userId });
  if (error) console.error("ticket_clicks:", error.message); // a lost click must never block the buy link
}
