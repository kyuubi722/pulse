import { NextResponse } from "next/server";
import { getUserId, isAdmin } from "@/lib/auth";
import { decideClaim } from "@/server/claims";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!(await isAdmin(userId))) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  const { id } = await params;
  const { decision, reviewNote } = await req.json();
  const result = await decideClaim(userId, id, decision, String(reviewNote ?? ""));
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
