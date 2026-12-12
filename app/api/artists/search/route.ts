import { NextResponse } from "next/server";
import { normalizeName } from "@/lib/names";
import { createPendingArtist, searchArtists } from "@/server/artists";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(await searchArtists(q));
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const name = typeof b?.name === "string" ? b.name : "";
  if (!normalizeName(name)) return NextResponse.json({ error: "name is required" }, { status: 400 }); // empty or symbols only
  return NextResponse.json(await createPendingArtist(name));
}
