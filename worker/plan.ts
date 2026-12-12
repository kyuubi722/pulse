// OWNER: dev3. Pure notifier rules, so tests need no database or clock.
import type { AppNotification, EventRow, SetRow } from "@/lib/types";

export const STARTING_SOON_MS = 60 * 60 * 1000;

export type Kind = AppNotification["kind"];
export interface PlanInput {
  sets: SetRow[];
  events: Pick<EventRow, "id" | "title" | "venueId" | "status">[];
  venueNames: Map<string, string>;
  artistNames: Map<string, string>;
  follows: { userId: string; artistId: string }[];
  prev: Map<string, string> | null; // set id -> signature from the last tick; null on the first tick (baseline only)
  nowMs: number;
}
export interface NewNotification {
  userId: string;
  kind: Kind;
  setId: string;
  eventId: string;
  body: string;
  refresh: boolean; // true: the set changed, so an existing lineup_added row is rewritten and shown as new again
}
export interface Plan {
  notifications: NewNotification[];
  staleStartingSoon: string[]; // set ids whose start time moved: their starting_soon rows are out of date
  snapshot: Map<string, string>;
}

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });
const startOf = (sig: string) => sig.split("|")[1];

// A set counts while its event is open and the set is not over.
export function visible(set: SetRow, eventStatus: string | undefined, nowMs: number): boolean {
  return eventStatus === "open" && set.status !== "done" && Date.parse(set.endsAt) > nowMs;
}

export function signature(set: SetRow): string {
  return [set.artistId, set.startsAt, set.endsAt, set.eventId].join("|");
}

export function plan(input: PlanInput): Plan {
  const { sets, events, venueNames, artistNames, follows, prev, nowMs } = input;
  const eventById = new Map(events.map((e) => [e.id, e]));
  const followers = new Map<string, string[]>();
  for (const f of follows) followers.set(f.artistId, [...(followers.get(f.artistId) ?? []), f.userId]);

  const out: Plan = { notifications: [], staleStartingSoon: [], snapshot: new Map() };
  for (const set of sets) {
    const ev = eventById.get(set.eventId);
    if (!ev || !visible(set, ev.status, nowMs)) continue;
    const sig = signature(set);
    out.snapshot.set(set.id, sig);
    const users = followers.get(set.artistId) ?? [];
    const artist = artistNames.get(set.artistId) ?? "An artist you follow";
    const venue = venueNames.get(ev.venueId) ?? ev.title;
    const at = hhmm(set.startsAt);
    const push = (kind: Kind, body: string, refresh = false) => {
      for (const userId of users) out.notifications.push({ userId, kind, setId: set.id, eventId: ev.id, body, refresh });
    };

    if (prev) {
      const before = prev.get(set.id);
      if (before === undefined) push("lineup_added", `${artist} was added to ${ev.title}, on at ${at}.`);
      else if (before !== sig) {
        push("lineup_added", `${artist}'s set at ${venue} changed: now ${at} to ${hhmm(set.endsAt)}.`, true);
        if (startOf(before) !== set.startsAt) out.staleStartingSoon.push(set.id);
      }
    }
    const start = Date.parse(set.startsAt);
    if (set.status === "scheduled" && start - STARTING_SOON_MS <= nowMs && nowMs < start) push("starting_soon", `${artist} starts at ${at} at ${venue}.`);
    if (set.status === "live") push("on_stage", `${artist} is on stage now at ${venue}.`);
  }
  return out;
}

export const pushTitle: Record<Kind, string> = { lineup_added: "Added to a lineup", starting_soon: "Starting soon", on_stage: "On stage now" };

// web-push throws with statusCode; 404 and 410 mean the subscription is gone for good.
export const isGone = (err: unknown) => {
  const code = (err as { statusCode?: number } | null)?.statusCode;
  return code === 404 || code === 410;
};
