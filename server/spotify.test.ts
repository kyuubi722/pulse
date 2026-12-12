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
