import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setNowOnStage } from "@/server/events";

export async function POST(req: Request) {
  const { setId } = await req.json();
  await setNowOnStage(await getUserId(), setId);
  return NextResponse.json({ ok: true });
}
