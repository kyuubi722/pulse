import type { EventRow, Level, MapVenue, Source } from "@/lib/types";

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

// What a guest reads when a crowd report is not accepted.
export function reportMessage(reason: string | undefined): string {
  switch (reason) {
    case "outside_venue": return "You're not at the venue yet. Reports work within about 150 m of it. Your location wasn't saved.";
    case "too_soon": return "You already reported for this venue recently. You can report again in a while.";
    case "no_event": return "There's no event on at this venue right now, so there's nothing to report.";
    default: return "That report didn't go through. Try again.";
  }
}

// Screen-reader name of a map pin: venue, level or no data, where it comes from (or that sources disagree), trend.
export function pinLabel(v: Pick<MapVenue, "name" | "level" | "source" | "trend" | "lowConfidence">, selected = false): string {
  const parts = [v.name, v.level ? levelLabel[v.level] : "Not enough data yet"];
  if (v.level && v.lowConfidence) parts.push("sources disagree");
  else if (v.source) parts.push(sourceLabel(v.source));
  if (v.level && v.trend === "up") parts.push("getting busier");
  if (v.level && v.trend === "down") parts.push("getting quieter");
  if (selected) parts.push("selected");
  return parts.join(", ");
}

// Event row in the map's venue sheet: "Ticketed · 16+ · 212 going".
export function eventMeta(e: Pick<EventRow, "entry" | "minAge">, going: number): string {
  return [e.entry === "free" ? "Free" : "Ticketed", e.minAge ? `${e.minAge}+` : null, `${going} going`].filter(Boolean).join(" · ");
}
