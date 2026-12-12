// OWNER: dev3.
import type { AppNotification, Artist } from "@/lib/types";
import { fxArtists } from "./_fixtures";

export async function getArtist(artistId: string): Promise<Artist | null> {
  return fxArtists.find((a) => a.id === artistId) ?? null;
}
export async function setFollow(_userId: string, _artistId: string, _follow: boolean): Promise<void> {}
export async function listNotifications(_userId: string): Promise<AppNotification[]> {
  return [];
}
