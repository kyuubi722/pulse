import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { decideClaim } from "@/server/claims";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { decision, reviewNote } = await req.json();
  return NextResponse.json(await decideClaim(await getUserId(), id, decision, String(reviewNote ?? "")));
}
