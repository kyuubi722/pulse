// OWNER: dev3.
import type { AppNotification, Artist, EventListItem, SetRow } from "@/lib/types";
import { now } from "@/lib/time";
import { bucharestDay, buildList, loadDiscoverData, type DiscoverData } from "./discover";
import { fxArtists } from "./_fixtures";

const DAY_MS = 24 * 60 * 60 * 1000;
export const UPCOMING_DAYS = 14;

export interface ArtistGig {
  eventId: string;
  eventTitle: string;
  venueName: string;
  set: SetRow;
  level: EventListItem["level"];
  source: EventListItem["source"];
}

export interface ArtistGigs {
  tonight: ArtistGig[];
  upcoming: ArtistGig[];
}

// Pure: the artist's sets in open events, tonight (sets not over yet) and the next UPCOMING_DAYS days, soonest first.
export function buildArtistGigs(data: DiscoverData, artistId: string, nowMs: number): ArtistGigs {
  const seen = new Set<string>();
  const out: ArtistGigs = { tonight: [], upcoming: [] };
  for (let d = 0; d < UPCOMING_DAYS; d++) {
    const filters = d === 0 ? {} : { date: bucharestDay(new Date(nowMs + d * DAY_MS)) };
    for (const item of buildList(data, filters, nowMs)) {
      for (const set of data.sets) {
        if (set.eventId !== item.event.id || set.artistId !== artistId || seen.has(set.id)) continue;
        if (set.status === "done" || Date.parse(set.endsAt) < nowMs) continue;
        seen.add(set.id);
        (d === 0 ? out.tonight : out.upcoming).push({ eventId: item.event.id, eventTitle: item.event.title, venueName: item.venueName, set, level: item.level, source: item.source });
      }
    }
  }
  const bySet = (a: ArtistGig, b: ArtistGig) => a.set.startsAt.localeCompare(b.set.startsAt);
  out.tonight.sort(bySet);
  out.upcoming.sort(bySet);
  return out;
}

export async function getArtistGigs(artistId: string): Promise<ArtistGigs> {
  return buildArtistGigs(await loadDiscoverData(), artistId, now().getTime());
}

export async function getArtist(artistId: string): Promise<Artist | null> {
  return fxArtists.find((a) => a.id === artistId) ?? null;
}
export async function isFollowing(_userId: string, _artistId: string): Promise<boolean> {
  return false;
}
export async function setFollow(_userId: string, _artistId: string, _follow: boolean): Promise<void> {}
export async function listNotifications(_userId: string): Promise<AppNotification[]> {
  return [];
}
