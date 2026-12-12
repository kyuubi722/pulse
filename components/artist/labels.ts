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
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ }).replace(",", "").toLowerCase();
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
