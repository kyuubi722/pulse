import { NextResponse } from "next/server";
import { DEMO_MODE } from "@/lib/config";
import { setDemoClock } from "@/server/demo";

export async function POST(req: Request) {
  if (!DEMO_MODE) return NextResponse.json({ error: "demo_mode_off" }, { status: 403 });
  const { clock } = await req.json();
  await setDemoClock(clock ?? null);
  return NextResponse.json({ ok: true });
}
