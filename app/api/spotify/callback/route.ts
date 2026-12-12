import { NextResponse } from "next/server";

// OWNER: dev3. Exchange the code, call GET /me/top/artists once, run importTopArtists, redirect to /import.
export async function GET() {
  return NextResponse.json({ todo: "dev3: exchange code, import" }, { status: 501 });
}
