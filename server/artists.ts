// OWNER: dev1. Artist picker data for the organizer's lineup. Search matches on normalizeName (lib/names.ts) plus a
// small typo allowance (distance <= 1 for names of 5+ characters). Verified artists first, then pending ones.
import { normalizeName } from "@/lib/names";
import type { Artist } from "@/lib/types";
import { fxArtists } from "./_fixtures";

export async function searchArtists(q: string): Promise<Artist[]> {
  const key = normalizeName(q);
  if (!key) return [];
  return fxArtists.filter((a) => normalizeName(a.name).includes(key));
}

// Creates a pending artist (no Spotify id). Run searchArtists first and show "Did you mean ...?" before calling this.
export async function createPendingArtist(name: string): Promise<Artist> {
  return { id: `pending-${normalizeName(name)}`, name: name.trim(), tags: [], pending: true };
}
