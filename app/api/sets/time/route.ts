import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { BadEventError, ForbiddenError, updateSetTime } from "@/server/events";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { setId, startsAt, endsAt } = body as { setId?: unknown; startsAt?: unknown; endsAt?: unknown };
  if (typeof setId !== "string" || typeof startsAt !== "string" || typeof endsAt !== "string") {
    return NextResponse.json({ error: "setId, startsAt and endsAt are required" }, { status: 400 });
  }
  try {
    const result = await updateSetTime(await getUserId(), setId, startsAt, endsAt);
    return NextResponse.json({ ok: true, ...result });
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
