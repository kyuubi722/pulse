import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setFollow } from "@/server/follows";
import { parseFollowBody } from "./parse";

// Body: { artistId } or { artistIds: [...] } (Follow all on the profile page), plus follow: true | false.
export async function POST(req: Request) {
  const body = parseFollowBody(await req.json().catch(() => null));
  if (!body) return NextResponse.json({ ok: false, error: "artistId or artistIds required" }, { status: 400 });
  const userId = await getUserId();
  try {
    for (const id of body.artistIds) await setFollow(userId, id, body.follow);
  } catch {
    return NextResponse.json({ ok: false, error: "could not save follow" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
