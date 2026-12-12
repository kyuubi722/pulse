import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { listNotifications } from "@/server/follows";

export async function GET() {
  return NextResponse.json(await listNotifications(await getUserId()));
}
