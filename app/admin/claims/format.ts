// "submitted 2 h ago" on AdminClaims.dc.html.
export function timeAgo(iso: string, nowIso: string): string {
  const diff = Date.parse(nowIso) - Date.parse(iso);
  if (!Number.isFinite(diff)) return "";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

// Evidence link text without the scheme and trailing slash: "neonalley.ro/about".
export function shortUrl(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}
