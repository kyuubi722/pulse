import { NextResponse } from "next/server";
import { DEMO_MODE } from "@/lib/config";
import { now } from "@/lib/time";
import { replayHeroEvent, resetDemo, setDemoClock } from "@/server/demo";

export async function GET() {
  if (!DEMO_MODE) return NextResponse.json({ error: "demo_mode_off" }, { status: 403 });
  return NextResponse.json({ ok: true, demoMode: true, now: now().toISOString() });
}

export async function POST(req: Request) {
  if (!DEMO_MODE) return NextResponse.json({ error: "demo_mode_off" }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { action?: string; clock?: string | null };
  const action = body.action ?? "clock";

  if (action === "replay") {
    const result = await replayHeroEvent();
    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  }
  if (action === "reset") {
    const result = await resetDemo();
    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  }

  const result = await setDemoClock(body.clock ?? null);
  return NextResponse.json(result);
}
