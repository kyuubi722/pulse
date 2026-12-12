// Usage: npx tsx seed/realtime-check.ts   (needs the local stack and a loaded seed)
// Subscribes as a browser client (anon key) to the five Realtime tables, writes one row to each as the server, expects 5 events.
import { browserDb, serverDb } from "@/lib/supabase";

process.loadEnvFile(".env.local");
const TABLES = ["going", "reports", "venue_status", "sets", "notifications"] as const;

async function main() {
  const browser = browserDb();
  const server = serverDb();
  const got = new Set<string>();
  const ch = browser.channel("check");
  for (const table of TABLES) ch.on("postgres_changes", { event: "*", schema: "public", table }, () => got.add(table));
  await new Promise<void>((res, rej) => ch.subscribe((s) => (s === "SUBSCRIBED" ? res() : s === "CHANNEL_ERROR" || s === "TIMED_OUT" ? rej(new Error(s)) : undefined)));

  const { data: set } = await server.from("sets").select("id, event_id").limit(1).single();
  if (!set) throw new Error("load the seed first");
  const writes = [
    server.from("going").insert({ event_id: set.event_id, user_id: "rt-check" }),
    server.from("reports").insert({ venue_id: "v1", user_id: "rt-check", level: "busy" }),
    server.from("venue_status").insert({ event_id: set.event_id, level: "busy", by_user: "rt-check" }),
    server.from("sets").update({ status: "scheduled" }).eq("id", set.id),
    server.from("notifications").insert({ user_id: "rt-check", kind: "on_stage", set_id: set.id, body: "rt-check" }),
  ];
  for (const r of await Promise.all(writes)) if (r.error) throw new Error(r.error.message);
  await new Promise((r) => setTimeout(r, 2000));
  await server.from("going").delete().eq("user_id", "rt-check");
  await server.from("reports").delete().eq("user_id", "rt-check");
  await server.from("venue_status").delete().eq("by_user", "rt-check");
  await server.from("notifications").delete().eq("user_id", "rt-check");
  await browser.removeAllChannels();
  const missing = TABLES.filter((t) => !got.has(t));
  console.log(missing.length ? `MISSING: ${missing.join(", ")}` : `ok: events received for ${TABLES.join(", ")}`);
  process.exit(missing.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
