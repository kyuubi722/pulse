import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { BadEventError, ForbiddenError, setNowOnStage } from "@/server/events";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const setId = typeof (body as { setId?: unknown } | null)?.setId === "string" ? (body as { setId: string }).setId : "";
  if (!setId.trim()) {
    return NextResponse.json({ error: "setId is required" }, { status: 400 });
  }
  try {
    await setNowOnStage(await getUserId(), setId);
    return NextResponse.json({ ok: true });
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
