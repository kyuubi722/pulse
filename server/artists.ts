// OWNER: dev1. Artist picker data for the organizer's lineup. Search matches on normalizeName (lib/names.ts) plus a
// small typo allowance (distance <= 1 for names of 5+ characters). Verified artists first, then pending ones.
import { distance, normalizeName } from "@/lib/names";
import { serverDb } from "@/lib/supabase";
import type { Artist } from "@/lib/types";

type Row = { id: string; name: string; name_key: string; spotify_id: string | null; tags: string[]; photo_url: string | null; pending: boolean };
const toArtist = (r: Row): Artist => ({ id: r.id, name: r.name, spotifyId: r.spotify_id ?? undefined, tags: r.tags, photoUrl: r.photo_url ?? undefined, pending: r.pending || undefined });

// Pure: does a stored name key match the query key? Substring, or one typo for names of 5+ characters.
export function matchesKey(nameKey: string, key: string): boolean {
  if (nameKey.includes(key)) return true;
  return key.length >= 5 && distance(nameKey, key) <= 1;
}

export async function searchArtists(q: string): Promise<Artist[]> {
  const key = normalizeName(q);
  if (!key) return [];
  const { data, error } = await serverDb().from("artists").select("*");
  if (error) throw new Error(`artists: ${error.message}`);
  return (data as Row[])
    .filter((r) => matchesKey(r.name_key, key))
    .sort((a, b) => Number(a.pending) - Number(b.pending) || a.name.localeCompare(b.name))
    .map(toArtist);
}

// Creates a pending artist (no Spotify id). Run searchArtists first and show "Did you mean ...?" before calling this.
export async function createPendingArtist(name: string): Promise<Artist> {
  const clean = name.trim();
  const key = normalizeName(clean);
  if (!key) throw new Error("artist name is empty");
  const db = serverDb();
  const { data: same } = await db.from("artists").select("*").eq("name_key", key).limit(1); // never duplicate: same key returns the existing row
  if (same?.length) return toArtist(same[0] as Row);
  const { data, error } = await db.from("artists").insert({ id: `pending-${key}`, name: clean, name_key: key, tags: [], pending: true }).select().single();
  if (error) throw new Error(`artists: ${error.message}`);
  return toArtist(data as Row);
}
