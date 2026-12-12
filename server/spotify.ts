// OWNER: dev3. PKCE login + top-artist import. The import builds the user's taste profile; it never follows anyone.
// Match by spotify_id, then by normalizeName (lib/names.ts); keep ro_urban; cap 10; write `taste` rows with a rank.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Artist } from "@/lib/types";
import { normalizeName } from "@/lib/names";
import { serverDb } from "@/lib/supabase";
import fixtureTop from "@/seed/spotify_top_artists.json";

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

export const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
export const SPOTIFY_TOP_URL = "https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=50";
export const TASTE_CAP = 10;
export const SPOTIFY_TIMEOUT_MS = 4000; // per request; two requests keep the whole login under 10 s

export interface TopArtist { id: string; name: string }

// Pure: Spotify's top artists (in Spotify's order) to our artists. Match by spotify_id, then by normalizeName;
// keep ro_urban only; each artist once; cap TASTE_CAP; rank from 1. Spotify genres are never used.
export function matchTopArtists(items: TopArtist[], artists: Artist[]): { artist: Artist; rank: number }[] {
  const bySpotify = new Map(artists.filter((a) => a.spotifyId).map((a) => [a.spotifyId!, a]));
  const byKey = new Map<string, Artist>();
  for (const a of artists) if (!a.pending && !byKey.has(normalizeName(a.name))) byKey.set(normalizeName(a.name), a);
  const out: { artist: Artist; rank: number }[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const key = normalizeName(item.name ?? "");
    const a = bySpotify.get(item.id) ?? (key ? byKey.get(key) : undefined);
    if (!a || seen.has(a.id) || !a.tags.includes("ro_urban")) continue;
    seen.add(a.id);
    out.push({ artist: a, rank: out.length + 1 });
    if (out.length === TASTE_CAP) break;
  }
  return out;
}

// Pure: keeps the { id, name } of each item in Spotify's /me/top/artists answer; anything else is dropped.
export function parseTopArtists(json: unknown): TopArtist[] {
  const items = (json as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.filter((i): i is TopArtist => !!i && typeof i.id === "string" && typeof i.name === "string").map((i) => ({ id: i.id, name: i.name }));
}

export const fixtureTopArtists = (): TopArtist[] => parseTopArtists(fixtureTop);

// Code -> access token -> one call to /me/top/artists. The token is only held in this function and never stored.
export async function fetchTopArtists(cfg: SpotifyConfig, code: string, verifier: string, fetchFn: typeof fetch = fetch): Promise<TopArtist[]> {
  const tokenRes = await fetchFn(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: cfg.redirectUri, client_id: cfg.clientId, code_verifier: verifier }),
    signal: AbortSignal.timeout(SPOTIFY_TIMEOUT_MS),
  });
  if (!tokenRes.ok) throw new Error(`spotify token: ${tokenRes.status}`);
  const token = ((await tokenRes.json()) as { access_token?: unknown }).access_token;
  if (typeof token !== "string" || !token) throw new Error("spotify token: no access_token");
  const topRes = await fetchFn(SPOTIFY_TOP_URL, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(SPOTIFY_TIMEOUT_MS) });
  if (!topRes.ok) throw new Error(`spotify top artists: ${topRes.status}`);
  return parseTopArtists(await topRes.json());
}

type ArtistRow = { id: string; name: string; spotify_id: string | null; tags: string[] | null; photo_url: string | null; pending: boolean };

// Builds the user's taste profile from Spotify's top artists (the DEMO fixture when items is omitted) and replaces
// their taste rows. Returns the matched artists in rank order. Never writes follows.
export async function importTopArtists(userId: string, items: TopArtist[] = fixtureTopArtists()): Promise<Artist[]> {
  const db = serverDb();
  const { data, error } = await db.from("artists").select("id, name, spotify_id, tags, photo_url, pending");
  if (error) throw new Error(`artists: ${error.message}`);
  const artists = (data as ArtistRow[]).map((r): Artist => ({ id: r.id, name: r.name, spotifyId: r.spotify_id ?? undefined, tags: r.tags ?? [], photoUrl: r.photo_url ?? undefined, pending: r.pending || undefined }));
  const matched = matchTopArtists(items, artists);
  const del = await db.from("taste").delete().eq("user_id", userId);
  if (del.error) throw new Error(`taste: ${del.error.message}`);
  if (matched.length) {
    const ins = await db.from("taste").insert(matched.map((m) => ({ user_id: userId, artist_id: m.artist.id, rank: m.rank })));
    if (ins.error) throw new Error(`taste: ${ins.error.message}`);
  }
  return matched.map((m) => m.artist);
}
