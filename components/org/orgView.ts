// Pure display helpers for the organizer screens (OrgDashboard, OrgLive).
import type { EventRow, Source } from "@/lib/types";

const BUCHAREST_TZ = "Europe/Bucharest";

// Share of a set that has played, 0 to 1, from its own start and end times. null when the times cannot give one.
export function setProgress(startsAt: string, endsAt: string, nowMs: number): number | null {
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(nowMs) || end <= start) return null;
  return Math.min(1, Math.max(0, (nowMs - start) / (end - start)));
}

export type EventTag = { label: string; tone: "accent" | "default" };

export function eventStatusTag(status: EventRow["status"]): EventTag {
  if (status === "open") return { label: "Open", tone: "accent" };
  if (status === "draft") return { label: "Draft", tone: "default" };
  return { label: "Ended", tone: "default" };
}

// The dashboard asks for a Venue says level only for an open event whose level does not come from the venue.
export function needsVenueSays(event: Pick<EventRow, "status"> | null, source: Source | null): boolean {
  if (!event || event.status !== "open") return false;
  return source !== "venue" && source !== "both";
}

function bucharestDay(ms: number): string {
  return new Date(ms).toLocaleDateString("en-CA", { timeZone: BUCHAREST_TZ });
}

// "tonight" while the event runs or on its start day, otherwise "Sat 19 Dec".
export function eventDayLabel(event: Pick<EventRow, "startsAt" | "endsAt">, nowMs: number): string {
  const start = Date.parse(event.startsAt);
  const end = Date.parse(event.endsAt);
  if ((start <= nowMs && nowMs <= end) || bucharestDay(start) === bucharestDay(nowMs)) return "tonight";
  return new Date(start).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: BUCHAREST_TZ,
  });
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}
