import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { upsertEvent } from "@/server/events";

export async function POST(req: Request) {
  const { event, sets } = await req.json();
  return NextResponse.json(await upsertEvent(await getUserId(), event, sets ?? []));
}
