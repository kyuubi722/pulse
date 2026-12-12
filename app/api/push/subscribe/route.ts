import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { deletePushSubscription, savePushSubscription } from "@/server/follows";
import { parseSubscription } from "./parse";

// OWNER: dev3. Store a push subscription for the current user. Body: PushSubscription.toJSON().
export async function POST(req: Request) {
  const sub = parseSubscription(await req.json().catch(() => null));
  if (!sub) return NextResponse.json({ ok: false, error: "invalid push subscription" }, { status: 400 });
  try {
    await savePushSubscription(await getUserId(), sub);
  } catch {
    return NextResponse.json({ ok: false, error: "could not save subscription" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}

// Body: { endpoint }. Removes this browser's subscription (Turn off alerts).
export async function DELETE(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.endpoint !== "string") return NextResponse.json({ ok: false, error: "endpoint required" }, { status: 400 });
  try {
    await deletePushSubscription(await getUserId(), body.endpoint);
  } catch {
    return NextResponse.json({ ok: false, error: "could not remove subscription" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
