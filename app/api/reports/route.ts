import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { submitReport } from "@/server/reports";

export async function POST(req: Request) {
  const { venueId, level, lat, lng } = await req.json();
  return NextResponse.json(await submitReport(await getUserId(), venueId, level, lat, lng));
}
