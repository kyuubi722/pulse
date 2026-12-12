import { describe, expect, it } from "vitest";
import { authorizeUrl, challengeFor, checkCallback, makeState, makeVerifier, packPkce, sameHostUrl, spotifyConfig, unpackPkce } from "./spotify";

describe("PKCE", () => {
  it("challenge matches the RFC 7636 appendix B vector", () => {
    expect(challengeFor("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
  it("verifier is 43 to 128 unreserved chars and random", () => {
    const v = makeVerifier();
    expect(v).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(makeVerifier()).not.toBe(v);
  });
  it("cookie packs and unpacks; junk unpacks to null", () => {
    const s = makeState(), v = makeVerifier();
    expect(unpackPkce(packPkce(s, v))).toEqual({ state: s, verifier: v });
    for (const c of [undefined, "", "nodot", "a.short", "a.b.c", `x.${"!".repeat(50)}`]) expect(unpackPkce(c)).toBeNull();
  });
});

describe("spotifyConfig and authorizeUrl", () => {
  it("needs a client id; redirect defaults to 127.0.0.1", () => {
    expect(spotifyConfig({})).toBeNull();
    expect(spotifyConfig({ SPOTIFY_CLIENT_ID: "  " })).toBeNull();
    expect(spotifyConfig({ SPOTIFY_CLIENT_ID: "abc" })).toEqual({ clientId: "abc", redirectUri: "http://127.0.0.1:3000/api/spotify/callback" });
  });
  it("asks for user-top-read with S256 and the state", () => {
    const u = new URL(authorizeUrl({ clientId: "abc", redirectUri: "http://127.0.0.1:3000/api/spotify/callback" }, "CH", "ST"));
    expect(u.origin + u.pathname).toBe("https://accounts.spotify.com/authorize");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      client_id: "abc", response_type: "code", redirect_uri: "http://127.0.0.1:3000/api/spotify/callback",
      scope: "user-top-read", code_challenge_method: "S256", code_challenge: "CH", state: "ST",
    });
  });
});

describe("checkCallback", () => {
  const v = makeVerifier();
  const cookie = packPkce("goodstate", v);
  const p = (q: string) => new URLSearchParams(q);
  it("accepts a matching state with a code", () => {
    expect(checkCallback(p("code=C1&state=goodstate"), cookie)).toEqual({ ok: true, code: "C1", verifier: v });
  });
  it("rejects denial, wrong or missing state, missing cookie, missing code", () => {
    expect(checkCallback(p("error=access_denied&state=goodstate"), cookie)).toEqual({ ok: false, reason: "denied" });
    expect(checkCallback(p("code=C1&state=badstate"), cookie)).toEqual({ ok: false, reason: "bad_state" });
    expect(checkCallback(p("code=C1&state=goodstat"), cookie)).toEqual({ ok: false, reason: "bad_state" });
    expect(checkCallback(p("code=C1"), cookie)).toEqual({ ok: false, reason: "bad_state" });
    expect(checkCallback(p("code=C1&state=goodstate"), undefined)).toEqual({ ok: false, reason: "bad_state" });
    expect(checkCallback(p("state=goodstate"), cookie)).toEqual({ ok: false, reason: "no_code" });
  });
});

describe("sameHostUrl", () => {
  it("keeps the host the browser used", () => {
    const req = new Request("http://localhost:3000/api/spotify/login", { headers: { host: "127.0.0.1:3000" } });
    expect(sameHostUrl(req, "/profile?spotify=denied").toString()).toBe("http://127.0.0.1:3000/profile?spotify=denied");
  });
  it("ignores a junk host header", () => {
    const req = new Request("http://127.0.0.1:3000/x", { headers: { host: "evil.com/path" } });
    expect(sameHostUrl(req, "/profile").toString()).toBe("http://127.0.0.1:3000/profile");
  });
});

import { fetchTopArtists, fixtureTopArtists, matchTopArtists, parseTopArtists } from "./spotify";
import type { Artist } from "@/lib/types";

describe("matchTopArtists", () => {
  const A = (id: string, name: string, tags = ["ro_urban"], extra: Partial<Artist> = {}): Artist => ({ id, name, tags, ...extra });
  const artists = [
    A("a1", "Killa Fonic", ["ro_urban", "trap"], { spotifyId: "sp-kf" }),
    A("a2", "Candy Boy"),
    A("a3", "Vlad Rusu", ["techno"]),
    A("p1", "Candyboy", [], { pending: true }),
    ...Array.from({ length: 12 }, (_, i) => A(`x${i}`, `Extra ${i}`)),
  ];
  it("matches by spotify id first, then by normalized name, in Spotify order", () => {
    const out = matchTopArtists([{ id: "other", name: "candy-boy" }, { id: "sp-kf", name: "Renamed On Spotify" }], artists);
    expect(out.map((m) => [m.artist.id, m.rank])).toEqual([["a2", 1], ["a1", 2]]);
  });
  it("keeps only ro_urban, skips unknown names and duplicates, never matches pending artists by name", () => {
    const out = matchTopArtists([{ id: "1", name: "Vlad Rusu" }, { id: "2", name: "Nobody" }, { id: "3", name: "CandyBoy" }, { id: "4", name: "Candy Boy" }], artists);
    expect(out.map((m) => m.artist.id)).toEqual(["a2"]);
  });
  it("caps at 10 with ranks 1..10", () => {
    const out = matchTopArtists(Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, name: `Extra ${i}` })), artists);
    expect(out).toHaveLength(10);
    expect(out.map((m) => m.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("the demo fixture parses to its 8 items", () => {
    expect(fixtureTopArtists()).toHaveLength(8);
  });
});

describe("parseTopArtists", () => {
  it("keeps id and name only, drops bad items and ignores genres", () => {
    expect(parseTopArtists({ items: [{ id: "1", name: "A", genres: ["x"], popularity: 3 }, { id: 2, name: "B" }, null, { id: "3" }] })).toEqual([{ id: "1", name: "A" }]);
    for (const j of [null, {}, { items: "x" }, "str"]) expect(parseTopArtists(j)).toEqual([]);
  });
});

describe("fetchTopArtists", () => {
  const cfg = { clientId: "cid", redirectUri: "http://127.0.0.1:3000/api/spotify/callback" };
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  it("exchanges the code with the verifier, then calls top artists exactly once with the token", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return calls.length === 1 ? ok({ access_token: "TOKEN", token_type: "Bearer" }) : ok({ items: [{ id: "s1", name: "Rashid" }] });
    }) as typeof fetch;
    expect(await fetchTopArtists(cfg, "CODE", "VERIFIER", f)).toEqual([{ id: "s1", name: "Rashid" }]);
    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe("https://accounts.spotify.com/api/token");
    expect(Object.fromEntries(new URLSearchParams(String(calls[0].init?.body)))).toEqual({ grant_type: "authorization_code", code: "CODE", redirect_uri: cfg.redirectUri, client_id: "cid", code_verifier: "VERIFIER" });
    expect(calls[1].url).toBe("https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=50");
    expect((calls[1].init?.headers as Record<string, string>).authorization).toBe("Bearer TOKEN");
  });
  it("throws when the token exchange or the top call fails", async () => {
    const bad = (async () => new Response("no", { status: 400 })) as unknown as typeof fetch;
    await expect(fetchTopArtists(cfg, "C", "V", bad)).rejects.toThrow("spotify token: 400");
    let n = 0;
    const topFails = (async () => (++n === 1 ? ok({ access_token: "T" }) : new Response("", { status: 403 }))) as unknown as typeof fetch;
    await expect(fetchTopArtists(cfg, "C", "V", topFails)).rejects.toThrow("spotify top artists: 403");
  });
});
