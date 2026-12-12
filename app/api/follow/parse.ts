export interface FollowBody { artistIds: string[]; follow: boolean }

// Pure: accepts { artistId } or { artistIds: [...] } plus follow; null for anything else.
export function parseFollowBody(raw: unknown): FollowBody | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { artistId, artistIds, follow } = raw as Record<string, unknown>;
  const ids = Array.isArray(artistIds) ? artistIds : artistId !== undefined ? [artistId] : [];
  if (ids.length === 0 || !ids.every((id): id is string => typeof id === "string" && id.trim() !== "")) return null;
  return { artistIds: [...new Set(ids)], follow: follow === true };
}
