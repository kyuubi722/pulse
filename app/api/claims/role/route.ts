import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_IMPERSONATE_COOKIE, getUserId } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/config";
import { fxVenues } from "@/server/_fixtures";
import { getUserMemberships } from "@/server/claims";

export async function GET() {
  const userId = await getUserId();
  const memberships = await getUserMemberships(userId);
  return NextResponse.json({
    userId,
    demoMode: DEMO_MODE,
    memberships,
    demoVenues: DEMO_MODE ? fxVenues.map((v) => ({ id: v.id, name: v.name })) : [],
  });
}

export async function POST(req: Request) {
  if (!DEMO_MODE) {
    return NextResponse.json({ ok: false, error: "demo_mode_off" }, { status: 403 });
  }
  const { demoUserId } = (await req.json().catch(() => ({}))) as { demoUserId?: string | null };
  const store = await cookies();
  if (demoUserId) {
    store.set(DEMO_IMPERSONATE_COOKIE, demoUserId, { path: "/", httpOnly: true, sameSite: "lax" });
  } else {
    store.delete(DEMO_IMPERSONATE_COOKIE);
  }
  return NextResponse.json({ ok: true });
}
