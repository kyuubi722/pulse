import { NextResponse } from "next/server";
import { PKCE_COOKIE, PKCE_COOKIE_MAX_AGE, authorizeUrl, challengeFor, makeState, makeVerifier, packPkce, sameHostUrl, spotifyConfig } from "@/server/spotify";

// OWNER: dev3. Create a PKCE verifier cookie and redirect to Spotify with scope user-top-read.
// Open the app on 127.0.0.1 (not localhost): the cookie and Spotify's redirect URI must be on the same host.
export async function GET(req: Request) {
  const cfg = spotifyConfig();
  if (!cfg) return NextResponse.redirect(sameHostUrl(req, "/profile?spotify=not_configured"));
  const verifier = makeVerifier();
  const state = makeState();
  const res = NextResponse.redirect(authorizeUrl(cfg, challengeFor(verifier), state));
  res.cookies.set(PKCE_COOKIE, packPkce(state, verifier), { httpOnly: true, sameSite: "lax", path: "/api/spotify", maxAge: PKCE_COOKIE_MAX_AGE, secure: new URL(req.url).protocol === "https:" });
  return res;
}
