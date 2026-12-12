import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setVenueStatus } from "@/server/status";

export async function POST(req: Request) {
  const { eventId, level } = await req.json();
  return NextResponse.json(await setVenueStatus(await getUserId(), eventId, level));
}
