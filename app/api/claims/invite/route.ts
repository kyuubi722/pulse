import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { acceptManagerInvite, createManagerInvite } from "@/server/claims";

export async function POST(req: Request) {
  const userId = await getUserId();
  const body = (await req.json().catch(() => ({}))) as {
    action?: "create" | "accept";
    venueId?: string;
    token?: string;
  };

  if (body.action === "accept") {
    const res = await acceptManagerInvite(userId, String(body.token ?? ""));
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  const res = await createManagerInvite(userId, String(body.venueId ?? ""));
  const status = res.ok ? 200 : res.reason === "forbidden" ? 403 : 400;
  return NextResponse.json(res, { status });
}
