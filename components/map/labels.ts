import type { Level, Source } from "@/lib/types";

export const GENRES = ["ro_urban", "hip_hop", "trap", "pop", "techno", "house", "indie", "minimal"];

export const levelLabel: Record<Level, string> = { quiet: "Quiet", warming: "Warming", busy: "Busy", packed: "Packed" };

// "both" = venue status and guest reports agree enough to show both labels.
export function sourceLabel(s: Source | null): string {
  if (s === "venue") return "Venue says";
  if (s === "guests") return "Guests say";
  if (s === "both") return "Venue says + Guests say";
  if (s === "going") return "People going";
  return "";
}

export interface TonightFilters {
  tag?: string;
  entry?: "free" | "ticketed";
  maxMinAge?: number;
  q?: string;
}

export function discoverQuery(f: TonightFilters): string {
  const p = new URLSearchParams();
  if (f.tag) p.set("tag", f.tag);
  if (f.entry) p.set("entry", f.entry);
  if (f.maxMinAge !== undefined) p.set("maxMinAge", String(f.maxMinAge));
  if (f.q?.trim()) p.set("q", f.q.trim());
  return p.toString();
}
