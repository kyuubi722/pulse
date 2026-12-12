import { NextResponse } from "next/server";
import { getVenuePage } from "@/server/venues";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getVenuePage(id);
  return data ? NextResponse.json(data) : NextResponse.json({ error: "not_found" }, { status: 404 });
}
