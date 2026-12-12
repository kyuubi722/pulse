// Pure: POST /api/notifications body. { ids: ["1", "2"] } marks those read; {} or { all: true } marks every unread one.
// Returns undefined for "all", an id list, or null when the body is invalid.
export function parseReadBody(raw: unknown): string[] | undefined | null {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) return null;
  const { ids } = raw as Record<string, unknown>;
  if (ids === undefined) return undefined;
  if (!Array.isArray(ids) || ids.length === 0) return null;
  const out = ids.map((id) => (typeof id === "number" && Number.isInteger(id) ? String(id) : id));
  return out.every((id): id is string => typeof id === "string" && /^\d+$/.test(id)) ? [...new Set(out)] : null;
}
