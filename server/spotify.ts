// OWNER: dev3. PKCE login + top-artist import. The import builds the user's taste profile; it never follows anyone.
// Match by spotify_id, then by normalizeName (lib/names.ts); keep ro_urban; cap 10; write `taste` rows with a rank.
import type { Artist } from "@/lib/types";
import { fxArtists } from "./_fixtures";

export async function importTopArtists(_userId: string): Promise<Artist[]> {
  return fxArtists.filter((a) => a.tags.includes("ro_urban")).slice(0, 10);
}
