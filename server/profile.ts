// OWNER: dev3. The user's profile: a display name and the taste list from the Spotify import, each with a following flag.
import type { ProfileData } from "@/lib/types";
import { fxArtists } from "./_fixtures";

export async function getProfile(userId: string): Promise<ProfileData> {
  const taste = fxArtists.filter((a) => a.tags.includes("ro_urban")).map((artist, i) => ({ artist, rank: i + 1, following: false }));
  return { userId, displayName: "", taste };
}

export async function setDisplayName(_userId: string, _name: string): Promise<void> {}
