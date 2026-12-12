import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { BadEventError, ForbiddenError, upsertEvent } from "@/server/events";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { event, sets } = body as { event?: unknown; sets?: unknown };
  try {
    const saved = await upsertEvent(await getUserId(), event as Parameters<typeof upsertEvent>[1], Array.isArray(sets) ? sets : []);
    return NextResponse.json(saved);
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
