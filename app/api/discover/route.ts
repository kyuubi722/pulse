import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { BadFilter, listEvents, parseFilters } from "@/server/discover";

export async function GET(req: Request) {
  try {
    return NextResponse.json(await listEvents(parseFilters(new URL(req.url).searchParams), await getUserId()));
  } catch (e) {
    if (e instanceof BadFilter) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
