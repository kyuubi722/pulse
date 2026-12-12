import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { listFollowedTonight } from "@/server/follows";

// Followed artists playing tonight, for FollowedTonightStrip.
export async function GET() {
  try {
    return NextResponse.json(await listFollowedTonight(await getUserId()));
  } catch {
    return NextResponse.json({ error: "could not load followed artists" }, { status: 503 });
  }
}
