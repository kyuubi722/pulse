import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { logTicketClick } from "@/server/going";

export async function POST(req: Request) {
  const { eventId } = await req.json();
  await logTicketClick(await getUserId(), eventId);
  return NextResponse.json({ ok: true });
}
