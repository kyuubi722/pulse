import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { BadEventError, closeEvent, ForbiddenError } from "@/server/events";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const eventId =
    typeof (body as { eventId?: unknown } | null)?.eventId === "string"
      ? (body as { eventId: string }).eventId
      : "";
  if (!eventId.trim()) {
    return NextResponse.json({ error: "eventId is required" }, { status: 400 });
  }
  try {
    const closed = await closeEvent(await getUserId(), eventId.trim());
    return NextResponse.json(closed);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof BadEventError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}
