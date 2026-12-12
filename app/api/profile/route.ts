import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getProfile, setDisplayName } from "@/server/profile";

export async function GET() {
  return NextResponse.json(await getProfile(await getUserId()));
}

export async function POST(req: Request) {
  const { displayName } = await req.json();
  await setDisplayName(await getUserId(), String(displayName ?? "").slice(0, 40));
  return NextResponse.json({ ok: true });
}
