// OWNER: dev3. Runs every 15 s on now(): notifier (lineup_added, starting_soon, on_stage) and push delivery.
// Start with: npm run worker   (reads .env.local; in DEMO_MODE it picks up DEMO_CLOCK from .env.local on every tick)
import { readFileSync } from "node:fs";
import * as webpush from "web-push";
import { serverDb } from "@/lib/supabase";
import { now, setNow } from "@/lib/time";
import { isGone, plan, pushTitle, type NewNotification } from "./plan";

const TICK_MS = 15_000;
const ENV_FILE = ".env.local";
try { process.loadEnvFile(ENV_FILE); } catch { console.warn(`no ${ENV_FILE}; using the process environment`); }
const DEMO = process.env.DEMO_MODE === "true";

// The demo controls write DEMO_CLOCK to .env.local; this process cannot see an in-memory setNow from the Next server.
function syncDemoClock() {
  if (!DEMO) return;
  try {
    const m = readFileSync(ENV_FILE, "utf8").match(/^DEMO_CLOCK=(.*)$/m);
    const v = m?.[1].trim().replace(/^["']|["']$/g, "");
    setNow(v && !Number.isNaN(Date.parse(v)) ? v : null);
  } catch { /* keep the last clock */ }
}

const vapid = { pub: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv: process.env.VAPID_PRIVATE_KEY, subject: process.env.VAPID_SUBJECT || "mailto:team@example.com" };
const pushOn = !!(vapid.pub && vapid.priv);
if (pushOn) webpush.setVapidDetails(vapid.subject, vapid.pub!, vapid.priv!);
else console.warn("VAPID keys missing: notifications go to the inbox only, no web push");

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- untyped Supabase rows, mapped below
async function all(table: string, cols: string): Promise<Row[]> {
  const { data, error } = await serverDb().from(table).select(cols).range(0, 9999);
  if (error) throw new Error(`${table}: ${error.message}`);
  return data ?? [];
}

let snapshot: Map<string, string> | null = null;

async function write(list: NewNotification[], createdAt: string) {
  const db = serverDb();
  const row = (n: NewNotification) => ({ user_id: n.userId, kind: n.kind, set_id: n.setId, body: n.body, created_at: createdAt, read_at: null });
  const fresh = list.filter((n) => !n.refresh);
  const changed = list.filter((n) => n.refresh);
  const inserted: Row[] = [];
  if (fresh.length) {
    const { data, error } = await db.from("notifications").upsert(fresh.map(row), { onConflict: "user_id,set_id,kind", ignoreDuplicates: true }).select("user_id, kind, set_id, body");
    if (error) throw new Error(`notifications: ${error.message}`);
    inserted.push(...(data ?? []));
  }
  if (changed.length) {
    const { data, error } = await db.from("notifications").upsert(changed.map(row), { onConflict: "user_id,set_id,kind" }).select("user_id, kind, set_id, body");
    if (error) throw new Error(`notifications: ${error.message}`);
    inserted.push(...(data ?? []));
  }
  return inserted;
}

async function deliver(rows: Row[], eventOf: Map<string, string>) {
  if (!pushOn || rows.length === 0) return;
  const users = [...new Set(rows.map((r) => r.user_id as string))];
  const { data: subs, error } = await serverDb().from("push_subscriptions").select("user_id, endpoint, p256dh, auth").in("user_id", users);
  if (error) throw new Error(`push_subscriptions: ${error.message}`);
  const gone = new Set<string>();
  let sent = 0;
  await Promise.all(rows.flatMap((r) => (subs ?? []).filter((s) => s.user_id === r.user_id).map(async (s) => {
    const payload = JSON.stringify({ title: pushTitle[r.kind as keyof typeof pushTitle], body: r.body, url: eventOf.has(r.set_id) ? `/event/${eventOf.get(r.set_id)}` : "/inbox", tag: `${r.kind}-${r.set_id}` });
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 }); sent++; }
    catch (e) { if (isGone(e)) gone.add(s.endpoint); else console.warn(`push failed (${(e as { statusCode?: number }).statusCode ?? "network"})`); }
  })));
  if (gone.size) await serverDb().from("push_subscriptions").delete().in("endpoint", [...gone]);
  if (sent || gone.size) console.log(`push: ${sent} sent, ${gone.size} expired subscriptions removed`);
}

async function tick() {
  syncDemoClock();
  const nowMs = now().getTime();
  const [sets, events, venues, artists, follows] = await Promise.all([
    all("sets", "id, event_id, artist_id, starts_at, ends_at, status"),
    all("events", "id, title, venue_id, status"),
    all("venues", "id, name"),
    all("artists", "id, name"),
    all("follows", "user_id, artist_id"),
  ]);
  const p = plan({
    sets: sets.map((s) => ({ id: s.id, eventId: s.event_id, artistId: s.artist_id, startsAt: s.starts_at, endsAt: s.ends_at, status: s.status })),
    events: events.map((e) => ({ id: e.id, title: e.title, venueId: e.venue_id, status: e.status })),
    venueNames: new Map(venues.map((v) => [v.id, v.name])),
    artistNames: new Map(artists.map((a) => [a.id, a.name])),
    follows: follows.map((f) => ({ userId: f.user_id, artistId: f.artist_id })),
    prev: snapshot,
    nowMs,
  });
  if (p.staleStartingSoon.length) {
    const { error } = await serverDb().from("notifications").delete().eq("kind", "starting_soon").in("set_id", p.staleStartingSoon);
    if (error) throw new Error(`notifications: ${error.message}`);
  }
  const rows = await write(p.notifications, new Date(nowMs).toISOString());
  snapshot = p.snapshot; // only after the writes worked, so a failed tick is retried
  if (rows.length) console.log(`${new Date(nowMs).toISOString()} notified: ${rows.map((r) => `${r.kind}:${r.set_id}->${r.user_id}`).join(", ")}`);
  await deliver(rows, new Map(sets.map((s) => [s.id as string, s.event_id as string])));
}

let running = false;
async function safeTick() {
  if (running) return;
  running = true;
  try { await tick(); } catch (e) { console.error("tick failed:", (e as Error).message); } finally { running = false; }
}

setInterval(() => void safeTick(), TICK_MS);
void safeTick();
console.log(`pulse worker running every ${TICK_MS / 1000} s${DEMO ? " (DEMO_MODE, clock from .env.local)" : ""}${pushOn ? ", web push on" : ""}`);
