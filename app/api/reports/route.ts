import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { submitReport } from "@/server/reports";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({})); // a bad body is just an invalid report, never a 500
  const { venueId, level, lat, lng } = b && typeof b === "object" ? b : ({} as Record<string, unknown>);
  return NextResponse.json(await submitReport(await getUserId(), venueId, level, Number(lat), Number(lng)));
}
