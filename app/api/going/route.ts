import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getGoing, setGoing } from "@/server/going";

export async function GET(req: Request) {
  const eventId = new URL(req.url).searchParams.get("eventId");
  if (!eventId) return NextResponse.json({ error: "eventId required" }, { status: 400 });
  return NextResponse.json(await getGoing(await getUserId(), eventId));
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.eventId !== "string") return NextResponse.json({ ok: false, error: "eventId required" }, { status: 400 });
  return NextResponse.json(await setGoing(await getUserId(), body.eventId, Boolean(body.going)));
}
