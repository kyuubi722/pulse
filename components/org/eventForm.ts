// OWNER: dev4. Pure validation, date/time, and artist near-match helpers for the event builder.
import { distance, normalizeName } from "@/lib/names";
import type { Artist, EventRow, SetRow } from "@/lib/types";

export interface LineupDraftRow {
  id: string;
  artistId: string;
  artistName: string;
  artistPending?: boolean;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status?: SetRow["status"];
}

export interface EventFormInput {
  eventId?: string;
  venueId: string;
  title: string;
  date: string; // YYYY-MM-DD
  doorsTime: string; // HH:MM
  endsTime: string; // HH:MM
  capacity: string;
  description: string;
  entry: "free" | "ticketed";
  minAge: string;
  ticketUrl: string;
  openTonight: boolean;
  sets: LineupDraftRow[];
}

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BUCHAREST_TZ = "Europe/Bucharest";

export function defaultEventDate(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: BUCHAREST_TZ });
}

export function bucharestHHMM(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUCHAREST_TZ,
  });
}

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function shiftBucharestIsoByDays(iso: string, days: number): string {
  const dt = new Date(iso);
  const nextYmd = addDays(defaultEventDate(dt), days);
  return bucharestIso(nextYmd, bucharestHHMM(iso));
}

// Returns the Europe/Bucharest UTC offset string (+02:00 or +03:00) for a given local date.
export function bucharestOffset(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BUCHAREST_TZ,
    timeZoneName: "shortOffset",
  }).formatToParts(probe);
  const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+2";
  const match = tz.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return "+02:00";
  const [, sign, hh, mm = "00"] = match;
  return `${sign}${hh.padStart(2, "0")}:${mm}`;
}

export function bucharestIso(ymd: string, hhmm: string): string {
  return `${ymd}T${hhmm}:00${bucharestOffset(ymd)}`;
}

export function resolveEventWindow(date: string, doorsTime: string, endsTime: string): { startsAt: string; endsAt: string } {
  const endDate = endsTime <= doorsTime ? addDays(date, 1) : date;
  return {
    startsAt: bucharestIso(date, doorsTime),
    endsAt: bucharestIso(endDate, endsTime),
  };
}

export function resolveSetWindow(date: string, doorsTime: string, startTime: string, endTime: string): { startsAt: string; endsAt: string } {
  const startDate = startTime < doorsTime ? addDays(date, 1) : date;
  const endDate = endTime <= startTime ? addDays(startDate, 1) : startDate;
  return {
    startsAt: bucharestIso(startDate, startTime),
    endsAt: bucharestIso(endDate, endTime),
  };
}

export function isHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateEventForm(input: EventFormInput): string | null {
  if (!input.title.trim()) return "Event name is required.";
  if (!DATE_RE.test(input.date) || Number.isNaN(Date.parse(input.date))) return "Date must be YYYY-MM-DD.";
  if (!HHMM_RE.test(input.doorsTime)) return "Doors time must be HH:MM (24-hour).";
  if (!HHMM_RE.test(input.endsTime)) return "Ends time must be HH:MM (24-hour).";

  const ageRaw = input.minAge.trim();
  if (ageRaw !== "") {
    const age = Number(ageRaw);
    if (!/^\d+$/.test(ageRaw) || !Number.isInteger(age) || age < 0) {
      return "Minimum age must be a whole number.";
    }
  }

  const urlRaw = input.ticketUrl.trim();
  if (urlRaw !== "" && !isHttpUrl(urlRaw)) {
    return "Buy link must start with http:// or https://.";
  }

  for (let i = 0; i < input.sets.length; i++) {
    const row = input.sets[i];
    if (!row.artistId.trim()) return `Set ${i + 1}: pick or add an artist from search.`;
    if (!HHMM_RE.test(row.startTime) || !HHMM_RE.test(row.endTime)) {
      return `Set ${i + 1}: start and end times must be HH:MM.`;
    }
  }

  return null;
}

export function buildEventPayload(
  input: EventFormInput,
  generatedEventId: string,
): { event: EventRow; sets: SetRow[] } {
  const eventId = input.eventId ?? generatedEventId;
  const { startsAt, endsAt } = resolveEventWindow(input.date, input.doorsTime, input.endsTime);
  const ageRaw = input.minAge.trim();
  const urlRaw = input.ticketUrl.trim();
  const descRaw = input.description.trim();

  const event: EventRow = {
    id: eventId,
    venueId: input.venueId,
    title: input.title.trim(),
    startsAt,
    endsAt,
    status: input.openTonight ? "open" : "draft",
    entry: input.entry,
    ...(ageRaw !== "" ? { minAge: Number(ageRaw) } : {}),
    ...(urlRaw !== "" ? { ticketUrl: urlRaw } : {}),
    ...(descRaw !== "" ? { description: descRaw } : {}),
  };

  const sets: SetRow[] = input.sets.map((row, idx) => {
    const win = resolveSetWindow(input.date, input.doorsTime, row.startTime, row.endTime);
    return {
      id: row.id || `${eventId}-s${idx + 1}`,
      eventId,
      artistId: row.artistId,
      startsAt: win.startsAt,
      endsAt: win.endsAt,
      status: row.status ?? "scheduled",
    };
  });

  return { event, sets };
}

export type PickerViewMode = "idle" | "searching" | "exact" | "suggest" | "add";

// Determines whether the artist picker shows exact results, "Did you mean ...?" suggestions, or "Add new artist".
export function getPickerViewMode(input: {
  query: string;
  loading: boolean;
  results: Artist[];
  dismissedSuggestions: boolean;
}): PickerViewMode {
  const key = normalizeName(input.query);
  if (!key) return "idle";
  if (input.loading) return "searching";
  const exact = input.results.some((a) => normalizeName(a.name) === key);
  if (exact) return "exact";
  if (input.results.length > 0 && !input.dismissedSuggestions) return "suggest";
  return "add";
}

// Ranks close artist matches for the "Did you mean ...?" confirmation step.
export function findNearMatches(query: string, candidates: Artist[]): Artist[] {
  const key = normalizeName(query);
  if (!key) return [];
  const scored: { artist: Artist; score: number }[] = [];
  for (const artist of candidates) {
    const candidateKey = normalizeName(artist.name);
    if (!candidateKey) continue;
    const d = distance(candidateKey, key);
    const maxAllowed = Math.max(2, Math.floor(Math.max(key.length, candidateKey.length) / 3));
    if (candidateKey.includes(key) || key.includes(candidateKey) || d <= maxAllowed) {
      scored.push({ artist, score: candidateKey === key ? 0 : d });
    }
  }
  return scored
    .sort((a, b) => a.score - b.score || Number(Boolean(a.artist.pending)) - Number(Boolean(b.artist.pending)))
    .map((s) => s.artist)
    .slice(0, 5);
}

export function eventToFormInput(
  event: EventRow,
  sets: {
    id: string;
    artistId: string;
    artistName: string;
    artistPending?: boolean;
    startsAt: string;
    endsAt: string;
    status?: SetRow["status"];
  }[],
  capacity: number,
): EventFormInput {
  return {
    eventId: event.id,
    venueId: event.venueId,
    title: event.title,
    date: defaultEventDate(new Date(event.startsAt)),
    doorsTime: bucharestHHMM(event.startsAt),
    endsTime: bucharestHHMM(event.endsAt),
    capacity: String(capacity),
    description: event.description ?? "",
    entry: event.entry,
    minAge: event.minAge !== undefined ? String(event.minAge) : "",
    ticketUrl: event.ticketUrl ?? "",
    openTonight: event.status === "open",
    sets: sets.map((s) => ({
      id: s.id,
      artistId: s.artistId,
      artistName: s.artistName,
      artistPending: s.artistPending,
      startTime: bucharestHHMM(s.startsAt),
      endTime: bucharestHHMM(s.endsAt),
      status: s.status,
    })),
  };
}

export function buildDuplicateWeekPayload(
  source: EventRow,
  sourceSets: SetRow[],
  newEventId: string,
): { event: EventRow; sets: SetRow[] } {
  const event: EventRow = {
    ...source,
    id: newEventId,
    status: "draft",
    startsAt: shiftBucharestIsoByDays(source.startsAt, 7),
    endsAt: shiftBucharestIsoByDays(source.endsAt, 7),
  };
  const sets: SetRow[] = sourceSets.map((s, idx) => ({
    id: `${newEventId}-s${idx + 1}`,
    eventId: newEventId,
    artistId: s.artistId,
    startsAt: shiftBucharestIsoByDays(s.startsAt, 7),
    endsAt: shiftBucharestIsoByDays(s.endsAt, 7),
    status: "scheduled",
  }));
  return { event, sets };
}
