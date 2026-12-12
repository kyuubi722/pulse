import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { isCrowdLevel, setVenueStatus } from "@/server/status";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { eventId, level } = body as { eventId?: unknown; level?: unknown };
  if (typeof eventId !== "string" || !eventId.trim() || !isCrowdLevel(level)) {
    return NextResponse.json({ error: "eventId and valid level (quiet, busy, packed) are required" }, { status: 400 });
  }

  const result = await setVenueStatus(await getUserId(), eventId.trim(), level);
  if (!result.ok) {
    const status = result.reason === "not_allowed" ? 403 : 409;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}
