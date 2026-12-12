import { NextResponse } from "next/server";
import { getUserId, isAdmin } from "@/lib/auth";
import { listClaims, myClaim, requestClaim } from "@/server/claims";

export async function POST(req: Request) {
  const { venueId, ...form } = await req.json(); // venueId is null or absent when form.newVenue is set
  const result = await requestClaim(await getUserId(), venueId ?? null, form);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}

// ?venueId=... returns the caller's own claim; ?review=1 returns the pending queue for reviewers.
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const userId = await getUserId();
  if (p.get("review")) {
    if (!(await isAdmin(userId))) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    return NextResponse.json(await listClaims(userId));
  }
  return NextResponse.json(await myClaim(userId, p.get("venueId") ?? ""));
}
