import { NextResponse } from "next/server";

// OWNER: dev3. Create a PKCE verifier cookie and redirect to Spotify with scope user-top-read.
export async function GET() {
  return NextResponse.json({ todo: "dev3: redirect to Spotify" }, { status: 501 });
}
