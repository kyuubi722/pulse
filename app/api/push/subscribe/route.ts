import { NextResponse } from "next/server";

// OWNER: dev3. Store a push subscription for the current user.
export async function POST() {
  return NextResponse.json({ todo: "dev3" }, { status: 501 });
}
