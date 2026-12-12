// OWNER: dev5. Replay, clock control, reset.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DEMO_MODE } from "@/lib/config";
import { serverDb } from "@/lib/supabase";
import { now, setNow } from "@/lib/time";
import { requestClaim } from "@/server/claims";

export interface DemoActionResult {
  ok: boolean;
  now: string;
  message?: string;
  error?: string;
}

export const DEFAULT_DEMO_CLOCK = "2026-12-12T23:45:00+02:00";

const HERO_EVENT_ID = "e1";
const HERO_VENUE_ID = "v1";

function offsetIso(base: Date, minutesOffset: number): string {
  return new Date(base.getTime() + minutesOffset * 60_000).toISOString();
}

export function writeDemoClockEnv(iso: string | null, envPath = ".env.local"): void {
  const value = iso ?? "";
  const line = `DEMO_CLOCK=${value}`;
  if (!existsSync(/*turbopackIgnore: true*/ envPath)) {
    writeFileSync(envPath, `${line}\n`, "utf8");
    return;
  }
  const env = readFileSync(/*turbopackIgnore: true*/ envPath, "utf8");
  const next = /^DEMO_CLOCK=.*$/m.test(env)
    ? env.replace(/^DEMO_CLOCK=.*$/m, line)
    : `${env.endsWith("\n") || env === "" ? env : `${env}\n`}${line}\n`;
  writeFileSync(envPath, next, "utf8");
}

export async function setDemoClock(iso: string | null, envPath = ".env.local"): Promise<DemoActionResult> {
  if (!DEMO_MODE) {
    return { ok: false, now: now().toISOString(), error: "demo_mode_off" };
  }
  setNow(iso);
  writeDemoClockEnv(iso, envPath);
  return { ok: true, now: now().toISOString(), message: iso ? `Clock set to ${iso}` : "Clock reset to live time" };
}

export async function replayHeroEvent(): Promise<DemoActionResult> {
  const current = now();
  if (!DEMO_MODE) {
    return { ok: false, now: current.toISOString(), error: "demo_mode_off" };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: false,
      now: current.toISOString(),
      error: "supabase_not_configured",
      message: "SUPABASE_SERVICE_ROLE_KEY is not set; start local Supabase to persist replay rows.",
    };
  }

  const db = serverDb();

  const goingRows = Array.from({ length: 12 }, (_, idx) => ({
    event_id: HERO_EVENT_ID,
    user_id: `demo-replay-goer-${idx + 1}`,
    at: offsetIso(current, -45 + idx * 2),
  }));

  const reportRows = [
    { venue_id: HERO_VENUE_ID, user_id: "demo-replay-guest-1", level: "quiet" as const, at: offsetIso(current, -35) },
    { venue_id: HERO_VENUE_ID, user_id: "demo-replay-guest-2", level: "busy" as const, at: offsetIso(current, -20) },
    { venue_id: HERO_VENUE_ID, user_id: "demo-replay-guest-3", level: "packed" as const, at: offsetIso(current, -10) },
    { venue_id: HERO_VENUE_ID, user_id: "demo-replay-guest-4", level: "packed" as const, at: offsetIso(current, -5) },
    { venue_id: HERO_VENUE_ID, user_id: "demo-replay-guest-5", level: "packed" as const, at: offsetIso(current, -1) },
  ];

  const statusRows = [
    { event_id: HERO_EVENT_ID, level: "quiet" as const, at: offsetIso(current, -40), by_user: "demo-replay-org" },
    { event_id: HERO_EVENT_ID, level: "busy" as const, at: offsetIso(current, -20), by_user: "demo-replay-org" },
    { event_id: HERO_EVENT_ID, level: "packed" as const, at: current.toISOString(), by_user: "demo-replay-org" },
  ];

  const { error: goingErr } = await db.from("going").upsert(goingRows, { onConflict: "event_id,user_id" });
  if (goingErr) return { ok: false, now: current.toISOString(), error: goingErr.message };

  const { error: reportErr } = await db.from("reports").insert(reportRows);
  if (reportErr) return { ok: false, now: current.toISOString(), error: reportErr.message };

  const { error: statusErr } = await db.from("venue_status").insert(statusRows);
  if (statusErr) return { ok: false, now: current.toISOString(), error: statusErr.message };

  return {
    ok: true,
    now: current.toISOString(),
    message: `Replayed ${goingRows.length} going taps, ${reportRows.length} guest reports, and ${statusRows.length} venue statuses for ${HERO_EVENT_ID}.`,
  };
}

export async function resetDemo(envPath = ".env.local"): Promise<DemoActionResult> {
  if (!DEMO_MODE) {
    return { ok: false, now: now().toISOString(), error: "demo_mode_off" };
  }

  setNow(DEFAULT_DEMO_CLOCK);
  writeDemoClockEnv(DEFAULT_DEMO_CLOCK, envPath);
  const current = now();

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await requestClaim("demo-claimant", "v2", {
      contactName: "Ana Popescu",
      contactRole: "Booking Manager",
      contactEmail: "ana@venue2.ro",
      contactPhone: "+40 722 000 111",
      evidenceUrl: "https://example.com/venue2/team",
      note: "Seeded pending claim for demo loop",
    });
    return {
      ok: true,
      now: current.toISOString(),
      message: "Demo clock reset and sample pending claim queued.",
    };
  }

  const db = serverDb();
  const { error: goingErr } = await db.from("going").delete().like("user_id", "demo-replay-%");
  if (goingErr) return { ok: false, now: current.toISOString(), error: goingErr.message };

  const { error: reportErr } = await db.from("reports").delete().like("user_id", "demo-replay-%");
  if (reportErr) return { ok: false, now: current.toISOString(), error: reportErr.message };

  const { error: statusErr } = await db.from("venue_status").delete().eq("by_user", "demo-replay-org");
  if (statusErr) return { ok: false, now: current.toISOString(), error: statusErr.message };

  await db.from("claims").delete().eq("user_id", "demo-claimant");
  await requestClaim("demo-claimant", "v2", {
    contactName: "Ana Popescu",
    contactRole: "Booking Manager",
    contactEmail: "ana@venue2.ro",
    contactPhone: "+40 722 000 111",
    evidenceUrl: "https://example.com/venue2/team",
    note: "Seeded pending claim for demo loop",
  });

  return {
    ok: true,
    now: current.toISOString(),
    message: "Demo clock, replay rows, and pending claim reset.",
  };
}
