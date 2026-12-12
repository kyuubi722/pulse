// OWNER: dev3. The user's profile: a display name and the taste list from the Spotify import, each with a following flag.
import type { Artist, ProfileData } from "@/lib/types";
import { serverDb } from "@/lib/supabase";

export const DISPLAY_NAME_MAX = 40;

type TasteRow = { artist_id: string; rank: number; artists: { id: string; name: string; spotify_id: string | null; tags: string[] | null; photo_url: string | null; pending: boolean } | null };

// Pure: taste rows (joined with artists) plus the user's followed ids into the profile's taste list, by rank.
export function buildTaste(rows: TasteRow[], followed: string[]): ProfileData["taste"] {
  const f = new Set(followed);
  return rows
    .filter((r) => r.artists)
    .map((r) => {
      const a = r.artists!;
      const artist: Artist = { id: a.id, name: a.name, spotifyId: a.spotify_id ?? undefined, tags: a.tags ?? [], photoUrl: a.photo_url ?? undefined, pending: a.pending || undefined };
      return { artist, rank: r.rank, following: f.has(a.id) };
    })
    .sort((x, y) => x.rank - y.rank);
}

// Pure: trims, collapses spaces, strips control characters and caps the length.
export function cleanDisplayName(raw: unknown): string {
  return String(raw ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, DISPLAY_NAME_MAX);
}

export async function getProfile(userId: string): Promise<ProfileData> {
  const db = serverDb();
  const [profile, taste, follows] = await Promise.all([
    db.from("profiles").select("display_name").eq("user_id", userId).maybeSingle(),
    db.from("taste").select("artist_id, rank, artists(id, name, spotify_id, tags, photo_url, pending)").eq("user_id", userId),
    db.from("follows").select("artist_id").eq("user_id", userId),
  ]);
  for (const r of [profile, taste, follows]) if (r.error) throw new Error(`profile: ${r.error.message}`);
  return {
    userId,
    displayName: (profile.data as { display_name: string } | null)?.display_name ?? "",
    taste: buildTaste((taste.data ?? []) as unknown as TasteRow[], (follows.data ?? []).map((r: { artist_id: string }) => r.artist_id)),
  };
}

export async function setDisplayName(userId: string, name: string): Promise<void> {
  const { error } = await serverDb().from("profiles").upsert({ user_id: userId, display_name: cleanDisplayName(name) }, { onConflict: "user_id" });
  if (error) throw new Error(`profiles: ${error.message}`);
}
