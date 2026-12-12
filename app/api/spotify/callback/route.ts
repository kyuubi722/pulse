import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { PKCE_COOKIE, checkCallback, fetchTopArtists, importTopArtists, sameHostUrl, spotifyConfig } from "@/server/spotify";

// OWNER: dev3. Exchange the code, call GET /me/top/artists once, run importTopArtists, redirect to /profile.
// The access token lives only inside fetchTopArtists; nothing from Spotify but the matched artist ids is kept.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${PKCE_COOKIE}=`))?.slice(PKCE_COOKIE.length + 1);
  const check = checkCallback(url.searchParams, raw && decodeURIComponent(raw));
  const cfg = spotifyConfig();
  let target = "/profile?spotify=imported";
  if (!check.ok) target = `/profile?spotify=${check.reason}`;
  else if (!cfg) target = "/profile?spotify=not_configured";
  else {
    try {
      await importTopArtists(await getUserId(), await fetchTopArtists(cfg, check.code, check.verifier));
    } catch {
      target = "/profile?spotify=error";
    }
  }
  const res = NextResponse.redirect(sameHostUrl(req, target));
  res.cookies.set(PKCE_COOKIE, "", { path: "/api/spotify", maxAge: 0 });
  return res;
}
