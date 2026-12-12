import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/config";
import { importTopArtists } from "@/server/spotify";

// DEMO_MODE and tests: imports from seed/spotify_top_artists.json without Spotify (works with the network off).
// Outside DEMO_MODE the only way to build a taste profile is the real Spotify login.
export async function POST() {
  if (!DEMO_MODE) return NextResponse.json({ error: "demo import is only available in DEMO_MODE" }, { status: 404 });
  try {
    return NextResponse.json(await importTopArtists(await getUserId()));
  } catch {
    return NextResponse.json({ error: "could not import" }, { status: 503 });
  }
}
