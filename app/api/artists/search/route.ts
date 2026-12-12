import { NextResponse } from "next/server";
import { createPendingArtist, searchArtists } from "@/server/artists";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(await searchArtists(q));
}

export async function POST(req: Request) {
  const { name } = await req.json();
  return NextResponse.json(await createPendingArtist(String(name ?? "")));
}
