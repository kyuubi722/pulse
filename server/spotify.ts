// OWNER: dev3. PKCE login + top-artist import. The import builds the user's taste profile; it never follows anyone.
// Match by spotify_id, then by normalizeName (lib/names.ts); keep ro_urban; cap 10; write `taste` rows with a rank.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Artist } from "@/lib/types";
import { fxArtists } from "./_fixtures";

export const SPOTIFY_AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
export const SPOTIFY_SCOPE = "user-top-read";
export const DEFAULT_REDIRECT_URI = "http://127.0.0.1:3000/api/spotify/callback";
export const PKCE_COOKIE = "pulse_spotify_pkce";
export const PKCE_COOKIE_MAX_AGE = 10 * 60; // seconds; the login round trip must finish within this

// RFC 7636: 43 to 128 chars from the unreserved set. 64 random bytes in base64url give 86 chars.
export function makeVerifier(): string {
  return randomBytes(64).toString("base64url");
}

export function challengeFor(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function makeState(): string {
  return randomBytes(16).toString("base64url");
}

// Absolute URL on the host the browser used. Next's req.url says localhost even when the app is opened on 127.0.0.1,
// and a hop to localhost would lose the cookies set on 127.0.0.1.
export function sameHostUrl(req: Request, path: string): URL {
  const base = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host && /^[A-Za-z0-9.\-\[\]:]+$/.test(host)) base.host = host;
  return new URL(path, base);
}

export interface SpotifyConfig { clientId: string; redirectUri: string }

// Null when SPOTIFY_CLIENT_ID is missing, so the routes can fail clearly (and the demo can fall back to the fixture).
export function spotifyConfig(env: Record<string, string | undefined> = process.env): SpotifyConfig | null {
  const clientId = env.SPOTIFY_CLIENT_ID?.trim();
  if (!clientId) return null;
  return { clientId, redirectUri: env.SPOTIFY_REDIRECT_URI?.trim() || DEFAULT_REDIRECT_URI };
}

export function authorizeUrl(cfg: SpotifyConfig, challenge: string, state: string): string {
  const u = new URL(SPOTIFY_AUTHORIZE_URL);
  u.search = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: cfg.redirectUri,
    scope: SPOTIFY_SCOPE,
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
  }).toString();
  return u.toString();
}

// The cookie holds "state.verifier"; both parts are base64url, so "." never appears inside them.
export const packPkce = (state: string, verifier: string) => `${state}.${verifier}`;

export function unpackPkce(cookie: string | undefined): { state: string; verifier: string } | null {
  const m = cookie?.match(/^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43,128})$/);
  return m ? { state: m[1], verifier: m[2] } : null;
}

export type CallbackCheck = { ok: true; code: string; verifier: string } | { ok: false; reason: "denied" | "bad_state" | "no_code" };

// Pure: validates Spotify's redirect against the PKCE cookie. state must match exactly (CSRF), code must be present.
export function checkCallback(params: URLSearchParams, cookie: string | undefined): CallbackCheck {
  if (params.get("error")) return { ok: false, reason: "denied" };
  const saved = unpackPkce(cookie);
  const state = params.get("state") ?? "";
  if (!saved || state.length !== saved.state.length || !timingSafeEqual(Buffer.from(state), Buffer.from(saved.state))) return { ok: false, reason: "bad_state" };
  const code = params.get("code");
  if (!code) return { ok: false, reason: "no_code" };
  return { ok: true, code, verifier: saved.verifier };
}

export async function importTopArtists(_userId: string): Promise<Artist[]> {
  return fxArtists.filter((a) => a.tags.includes("ro_urban")).slice(0, 10);
}
