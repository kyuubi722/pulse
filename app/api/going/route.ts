import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setGoing } from "@/server/going";

export async function POST(req: Request) {
  const { eventId, going } = await req.json();
  return NextResponse.json(await setGoing(await getUserId(), eventId, Boolean(going)));
}
