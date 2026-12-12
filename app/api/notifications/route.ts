import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { listInbox, markNotificationsRead } from "@/server/follows";
import { parseReadBody } from "./parse";

export async function GET() {
  try {
    return NextResponse.json(await listInbox(await getUserId()));
  } catch {
    return NextResponse.json({ error: "could not load notifications" }, { status: 503 });
  }
}

// Mark read. Body: { ids: [...] } or {} for every unread notification of the signed-in user.
export async function POST(req: Request) {
  const text = await req.text();
  let raw: unknown = undefined;
  if (text.trim()) {
    try { raw = JSON.parse(text); } catch { return NextResponse.json({ ok: false, error: "invalid JSON" }, { status: 400 }); }
  }
  const ids = parseReadBody(raw);
  if (ids === null) return NextResponse.json({ ok: false, error: "ids must be a non-empty list of notification ids" }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, marked: await markNotificationsRead(await getUserId(), ids) });
  } catch {
    return NextResponse.json({ ok: false, error: "could not update notifications" }, { status: 503 });
  }
}
