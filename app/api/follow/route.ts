import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setFollow } from "@/server/follows";

// Body: { artistId } or { artistIds: [...] } (Follow all on the profile page), plus follow: true | false.
export async function POST(req: Request) {
  const { artistId, artistIds, follow } = await req.json();
  const userId = await getUserId();
  for (const id of artistIds ?? [artistId]) await setFollow(userId, id, Boolean(follow));
  return NextResponse.json({ ok: true });
}
