const TZ = "Europe/Bucharest";

export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

// "Fri 12 Dec"
export const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ }).replace(",", "");

const day = (iso: string | number) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });

// "Tonight" for an event on today's date in Bucharest, else its short date.
export const whenLabel = (iso: string, nowMs: number) => (day(iso) === day(nowMs) ? "Tonight" : dayLabel(iso));

export const weekday = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", timeZone: TZ });

// Seeded titles repeat the venue ("Trap Night @ Club Ritmo"); the venue is shown on its own line, so drop it from the title.
export function shortTitle(title: string, venueName: string): string {
  const suffix = ` @ ${venueName}`;
  return title.endsWith(suffix) && title.length > suffix.length ? title.slice(0, -suffix.length) : title;
}

// "Ticketed · 18+" / "Free"
export function entryLine(entry: "free" | "ticketed", minAge?: number): string {
  return `${entry === "free" ? "Free" : "Ticketed"}${minAge ? ` · ${minAge}+` : ""}`;
}

// "Starts 23:00" before the event begins, "From 22:00" once it has.
export function startLabel(startsAt: string, nowMs: number): string {
  return `${Date.parse(startsAt) > nowMs ? "Starts" : "From"} ${hhmm(startsAt)}`;
}

// "in 1h 30m" until a set starts; "starting now" once it has.
export function startsIn(iso: string, nowMs: number): string {
  const m = Math.max(0, Math.round((Date.parse(iso) - nowMs) / 60_000));
  if (m === 0) return "starting now";
  const h = Math.floor(m / 60);
  return `in ${h ? `${h}h ` : ""}${m % 60}m`.trim();
}
