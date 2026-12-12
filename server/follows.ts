// OWNER: dev3.
import type { AppNotification, Artist, EventListItem, SetRow } from "@/lib/types";
import { now } from "@/lib/time";
import { bucharestDay, buildList, loadDiscoverData, type DiscoverData } from "./discover";
import { serverDb } from "@/lib/supabase";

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

export interface FollowedTonight {
  artistId: string;
  artistName: string;
  eventId: string;
  venueName: string;
  startsAt: string;
  endsAt: string;
  live: boolean;
}

// Pure: followed artists with a set tonight that is not over yet, one entry per artist (their live set, else the next one); live first, then soonest.
export function buildFollowedTonight(data: DiscoverData, followed: string[], nowMs: number): FollowedTonight[] {
  const out: FollowedTonight[] = [];
  for (const artistId of new Set(followed)) {
    const tonight = buildArtistGigs(data, artistId, nowMs).tonight;
    const gig = tonight.find((g) => g.set.status === "live") ?? tonight[0];
    const artist = data.artists.find((a) => a.id === artistId);
    if (!gig || !artist) continue;
    out.push({ artistId, artistName: artist.name, eventId: gig.eventId, venueName: gig.venueName, startsAt: gig.set.startsAt, endsAt: gig.set.endsAt, live: gig.set.status === "live" });
  }
  return out.sort((a, b) => Number(b.live) - Number(a.live) || a.startsAt.localeCompare(b.startsAt));
}

type ArtistRow = { id: string; name: string; spotify_id: string | null; tags: string[]; photo_url: string | null; pending: boolean };
const toArtist = (r: ArtistRow): Artist => ({ id: r.id, name: r.name, spotifyId: r.spotify_id ?? undefined, tags: r.tags ?? [], photoUrl: r.photo_url ?? undefined, pending: r.pending || undefined });

export async function getArtist(artistId: string): Promise<Artist | null> {
  const { data, error } = await serverDb().from("artists").select("*").eq("id", artistId).maybeSingle();
  if (error) throw new Error(`artists: ${error.message}`);
  return data ? toArtist(data as ArtistRow) : null;
}

export async function listFollowedIds(userId: string): Promise<string[]> {
  const { data, error } = await serverDb().from("follows").select("artist_id").eq("user_id", userId);
  if (error) throw new Error(`follows: ${error.message}`);
  return (data ?? []).map((r: { artist_id: string }) => r.artist_id);
}

export async function isFollowing(userId: string, artistId: string): Promise<boolean> {
  const { count, error } = await serverDb().from("follows").select("artist_id", { count: "exact", head: true }).eq("user_id", userId).eq("artist_id", artistId);
  if (error) throw new Error(`follows: ${error.message}`);
  return (count ?? 0) > 0;
}

export async function setFollow(userId: string, artistId: string, follow: boolean): Promise<void> {
  const db = serverDb();
  const { error } = follow
    ? await db.from("follows").upsert({ user_id: userId, artist_id: artistId }, { onConflict: "user_id,artist_id", ignoreDuplicates: true })
    : await db.from("follows").delete().eq("user_id", userId).eq("artist_id", artistId);
  if (error) throw new Error(`follows: ${error.message}`);
}

export async function listFollowedTonight(userId: string): Promise<FollowedTonight[]> {
  const [data, followed] = await Promise.all([loadDiscoverData(), listFollowedIds(userId)]);
  return buildFollowedTonight(data, followed, now().getTime());
}
type NotificationRow = { id: number | string; user_id: string; kind: AppNotification["kind"]; set_id: string; body: string; created_at: string; read_at: string | null };
const toNotification = (r: NotificationRow): AppNotification => ({ id: String(r.id), userId: r.user_id, kind: r.kind, setId: r.set_id, body: r.body, createdAt: r.created_at, readAt: r.read_at ?? undefined });
export const INBOX_LIMIT = 100;

export async function listNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await serverDb().from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(INBOX_LIMIT);
  if (error) throw new Error(`notifications: ${error.message}`);
  return (data as NotificationRow[]).map(toNotification);
}

export type InboxItem = AppNotification & { eventId?: string };

// The inbox rows plus each set's event id, so a row can open its event page.
export async function listInbox(userId: string): Promise<InboxItem[]> {
  const items = await listNotifications(userId);
  const setIds = [...new Set(items.map((n) => n.setId))];
  if (setIds.length === 0) return items;
  const { data, error } = await serverDb().from("sets").select("id, event_id").in("id", setIds);
  if (error) throw new Error(`sets: ${error.message}`);
  const eventOf = new Map((data ?? []).map((r: { id: string; event_id: string }) => [r.id, r.event_id]));
  return items.map((n) => ({ ...n, eventId: eventOf.get(n.setId) }));
}

// Marks the user's unread notifications read (only the given ids when ids is set). Returns how many changed.
export async function markNotificationsRead(userId: string, ids?: string[]): Promise<number> {
  let q = serverDb().from("notifications").update({ read_at: now().toISOString() }).eq("user_id", userId).is("read_at", null);
  if (ids) q = q.in("id", ids);
  const { data, error } = await q.select("id");
  if (error) throw new Error(`notifications: ${error.message}`);
  return data?.length ?? 0;
}

// One row per browser (endpoint is the key); a browser that signs in as someone else moves to that user.
export async function savePushSubscription(userId: string, sub: { endpoint: string; p256dh: string; auth: string }): Promise<void> {
  const { error } = await serverDb().from("push_subscriptions").upsert({ user_id: userId, endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth }, { onConflict: "endpoint" });
  if (error) throw new Error(`push_subscriptions: ${error.message}`);
}

export async function deletePushSubscription(userId: string, endpoint: string): Promise<void> {
  const { error } = await serverDb().from("push_subscriptions").delete().eq("user_id", userId).eq("endpoint", endpoint);
  if (error) throw new Error(`push_subscriptions: ${error.message}`);
}
