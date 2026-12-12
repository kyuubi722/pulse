export interface PushSub { endpoint: string; p256dh: string; auth: string }

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;

// Pure: PushSubscription.toJSON() -> the row we store. Null unless the endpoint is https and both keys are base64url.
export function parseSubscription(raw: unknown): PushSub | null {
  if (!raw || typeof raw !== "object") return null;
  const { endpoint, keys } = raw as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof endpoint !== "string" || endpoint.length > 2048) return null;
  try { if (new URL(endpoint).protocol !== "https:") return null; } catch { return null; }
  const p256dh = keys?.p256dh, auth = keys?.auth;
  if (typeof p256dh !== "string" || typeof auth !== "string" || !B64URL.test(p256dh) || !B64URL.test(auth) || p256dh.length > 200 || auth.length > 100) return null;
  return { endpoint, p256dh, auth };
}
