import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { listEvents } from "@/server/discover";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const maxAge = p.get("maxMinAge");
  return NextResponse.json(
    await listEvents({
      date: p.get("date") ?? undefined,
      tag: p.get("tag") ?? undefined,
      entry: (p.get("entry") as "free" | "ticketed" | null) ?? undefined,
      maxMinAge: maxAge ? Number(maxAge) : undefined,
      q: p.get("q") ?? undefined,
    }, await getUserId()),
  );
}
