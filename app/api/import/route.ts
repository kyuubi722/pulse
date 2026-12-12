import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { importTopArtists } from "@/server/spotify";

// DEMO_MODE and tests: imports from the fixture without Spotify.
export async function POST() {
  return NextResponse.json(await importTopArtists(await getUserId()));
}
