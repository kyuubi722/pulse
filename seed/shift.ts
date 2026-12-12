// Seed JSON is authored with SEED_DAY as "tonight"; the loader moves every timestamp so "tonight" is today (from now()).
export const SEED_DAY = "2026-12-12";
const DAY_MS = 86_400_000;

export function bucharestDay(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Europe/Bucharest" });
}

export function dayShiftMs(today: string): number {
  return Math.round((Date.parse(today) - Date.parse(SEED_DAY)) / DAY_MS) * DAY_MS;
}

// shortcut: shifts by whole 24h days, so across a DST change the local hour moves by one; fine for a demo week.
export function shiftIso(iso: string, shiftMs: number): string {
  const d = new Date(Date.parse(iso) + shiftMs);
  const off = new Intl.DateTimeFormat("en", { timeZone: "Europe/Bucharest", timeZoneName: "longOffset" })
    .formatToParts(d).find((p) => p.type === "timeZoneName")!.value.replace("GMT", "") || "+00:00";
  const local = new Date(d.getTime() + offMs(off)).toISOString().slice(0, 19);
  return `${local}${off}`;
}

function offMs(off: string): number {
  const m = /([+-])(\d\d):(\d\d)/.exec(off);
  return m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]) * 60_000 : 0;
}
