import { NextResponse } from "next/server";
import { getMapVenues } from "@/server/map";

export async function GET() {
  return NextResponse.json(await getMapVenues());
}
