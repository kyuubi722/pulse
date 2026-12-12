import type { Level, Source } from "@/lib/types";

export const levelLabel: Record<Level, string> = { quiet: "Quiet", warming: "Warming", busy: "Busy", packed: "Packed" };

export function sourceLabel(source: Source): string {
  if (source === "venue") return "Venue says";
  if (source === "guests") return "Guests say";
  if (source === "both") return "Venue and guests say";
  return "People going";
}

const TZ = "Europe/Bucharest";
export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ }).replace(",", "");
export const tagLine = (tags: string[]) => tags.filter((t) => t !== "ro_urban").map((t) => t.replace(/_/g, " ")).join(" / ");

export const kindLabel: Record<"lineup_added" | "starting_soon" | "on_stage", string> = {
  lineup_added: "Added to a lineup",
  starting_soon: "Starting soon",
  on_stage: "On stage now",
};

// hh:mm for today (Bucharest), else a short date.
export const when = (iso: string, nowMs: number) =>
  new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }) === new Date(nowMs).toLocaleDateString("en-CA", { timeZone: TZ }) ? hhmm(iso) : shortDate(iso);

// Length of the longest word in a name: sizes the artist heading so no word has to break.
export const longestWord = (name: string) => Math.max(1, ...name.trim().split(/\s+/).map((w) => [...w].length));

// "hip_hop", "trap" -> "Hip hop · Trap" (Artist.dc.html); ro_urban is an import marker, not a genre.
export const genreLine = (tags: string[]) =>
  tags.filter((t) => t !== "ro_urban").map((t) => { const s = t.replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }).join(" · ");

export const kindIcon: Record<"lineup_added" | "starting_soon" | "on_stage", "plus" | "clock" | "mic"> = {
  lineup_added: "plus",
  starting_soon: "clock",
  on_stage: "mic",
};

// "Trap Night @ Club Ritmo" at Club Ritmo -> "Trap Night", so a row can read "Club Ritmo · Trap Night" without repeating the venue.
export const titleAtVenue = (title: string, venueName: string) => {
  const suffix = ` @ ${venueName}`;
  return title.endsWith(suffix) && title.length > suffix.length ? title.slice(0, -suffix.length) : title;
};
