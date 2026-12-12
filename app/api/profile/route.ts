import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getProfile, setDisplayName } from "@/server/profile";

export async function GET() {
  try {
    return NextResponse.json(await getProfile(await getUserId()));
  } catch {
    return NextResponse.json({ error: "could not load profile" }, { status: 503 });
  }
}

// Body: { displayName }. Empty clears it; longer than 40 characters is cut.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || typeof body.displayName !== "string") return NextResponse.json({ ok: false, error: "displayName must be a string" }, { status: 400 });
  try {
    await setDisplayName(await getUserId(), body.displayName);
  } catch {
    return NextResponse.json({ ok: false, error: "could not save name" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
