import { NextResponse } from "next/server";
import { PKCE_COOKIE, checkCallback, sameHostUrl } from "@/server/spotify";

// OWNER: dev3. Exchange the code, call GET /me/top/artists once, run importTopArtists, redirect to /profile.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const cookie = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${PKCE_COOKIE}=`))?.slice(PKCE_COOKIE.length + 1);
  const check = checkCallback(url.searchParams, cookie && decodeURIComponent(cookie));
  const res = check.ok
    ? NextResponse.json({ ok: true, gotCode: true }) // task 5 replaces this with the token exchange and import
    : NextResponse.redirect(sameHostUrl(req, `/profile?spotify=${check.reason}`));
  res.cookies.set(PKCE_COOKIE, "", { path: "/api/spotify", maxAge: 0 });
  return res;
}
