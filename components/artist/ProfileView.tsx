"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EventListItem, ProfileData } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { RowChevron, SectionHeader } from "@/components/ui/parts";
import { artistPhoto } from "@/components/ui/photos";
import { hhmm } from "./labels";
import { outcomeMessage, shouldFallBack, spotifyOutcome } from "./profileMessages";
import "./artist.css";

const SPOTIFY_PROBE_MS = 2500;
const json = { "content-type": "application/json" };

// True when accounts.spotify.com answers within the probe time. Opaque (no-cors) answers count as reachable.
async function spotifyReachable(): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return false;
  try {
    await fetch("https://accounts.spotify.com/favicon.ico", { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(SPOTIFY_PROBE_MS) });
    return true;
  } catch {
    return false;
  }
}

export function ProfileView({ demoMode, spotifyParam }: { demoMode: boolean; spotifyParam?: string }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [msg, setMsg] = useState<{ text: string; alert?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tonight, setTonight] = useState<EventListItem[] | null>(null);
  const justFollowed = useRef(new Set<string>());
  const handled = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/profile", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const d: ProfileData = await r.json();
      setProfile(d); setName(d.displayName); setSavedName(d.displayName); setLoadError(false);
      return d;
    } catch { setLoadError(true); return null; }
  }, []);

  const demoImport = useCallback(async () => {
    setBusy("import");
    try {
      const r = await fetch("/api/import", { method: "POST" });
      if (!r.ok) throw new Error();
      setMsg({ text: outcomeMessage("error", true) });
    } catch { setMsg({ text: "Could not load the demo profile.", alert: true }); }
    await load();
    setBusy(null);
  }, [load]);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const outcome = spotifyOutcome(spotifyParam);
    if (outcome) window.history.replaceState(null, "", "/profile");
    if (shouldFallBack(outcome, demoMode)) { void demoImport(); return; }
    if (outcome) setMsg({ text: outcomeMessage(outcome, demoMode), alert: outcome !== "imported" });
    void load();
  }, [spotifyParam, demoMode, demoImport, load]);

  const empty = profile !== null && profile.taste.length === 0;
  useEffect(() => {
    if (!empty || tonight) return;
    fetch("/api/discover").then((r) => (r.ok ? r.json() : [])).then((d) => setTonight(Array.isArray(d) ? d : [])).catch(() => setTonight([]));
  }, [empty, tonight]);

  async function connect() {
    setBusy("connect"); setMsg(null);
    if (demoMode && !(await spotifyReachable())) { await demoImport(); return; }
    window.location.assign("/api/spotify/login");
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setBusy("name");
    try {
      const r = await fetch("/api/profile", { method: "POST", headers: json, body: JSON.stringify({ displayName: name }) });
      if (!r.ok) throw new Error();
      const d = await load();
      setMsg({ text: d?.displayName ? `Saved. You're ${d.displayName}.` : "Name cleared." });
    } catch { setMsg({ text: "Could not save your name. Try again.", alert: true }); }
    setBusy(null);
  }

  async function follow(artistIds: string[], on: boolean, key: string) {
    setBusy(key);
    try {
      const r = await fetch("/api/follow", { method: "POST", headers: json, body: JSON.stringify({ artistIds, follow: on }) });
      if (!r.ok) throw new Error();
      if (on) artistIds.forEach((id) => justFollowed.current.add(id));
      setProfile((p) => p && { ...p, taste: p.taste.map((t) => (artistIds.includes(t.artist.id) ? { ...t, following: on } : t)) });
    } catch { setMsg({ text: "Could not update follows. Try again.", alert: true }); }
    setBusy(null);
  }

  if (loadError && !profile) return <p className="profile__msg profile__msg--alert" role="alert">Could not load your profile. Check your connection and try again.</p>;
  if (!profile) return <p className="profile__msg" aria-busy="true">{busy === "import" ? "Loading the demo profile…" : "Loading…"}</p>;

  const notFollowed = profile.taste.filter((t) => !t.following).map((t) => t.artist.id);
  const letter = (savedName.trim().charAt(0) || "?").toUpperCase();
  return (
    <>
      <form className="profile__name" onSubmit={saveName}>
        <span className="profile__avatar" aria-hidden="true">{letter}</span>
        <span className="ui-field profile__field">
          <label className="ui-label" htmlFor="display-name">Display name</label>
          <input id="display-name" className="ui-input" value={name} maxLength={40} autoComplete="nickname" placeholder="What should we call you?" onChange={(e) => setName(e.target.value)} />
        </span>
        <button type="submit" className="pulse-btn pulse-btn--secondary pulse-btn--lg" disabled={busy !== null || name.trim() === savedName}>Save</button>
      </form>

      {msg && <p className={msg.alert ? "profile__msg profile__msg--alert" : "profile__msg"} role={msg.alert ? "alert" : "status"}>{msg.text}</p>}

      <div className="profile__spotify">
        <span className={empty ? "profile__spicon" : "profile__spicon profile__spicon--on"} aria-hidden="true"><Icon name="spotify" size={19} /></span>
        <span className="profile__sptext">{empty ? "Spotify" : "Connected to Spotify"}</span>
        <button type="button" className={empty ? "pulse-btn pulse-btn--primary pulse-btn--md" : "pulse-btn pulse-btn--secondary pulse-btn--md"} disabled={busy !== null} onClick={connect}>
          {busy === "connect" || busy === "import" ? "Connecting…" : empty ? "Connect Spotify" : "Re-import from Spotify"}
        </button>
      </div>

      <div className="profile__section">
        <SectionHeader
          title="Your taste"
          action={!empty && (
            <button type="button" className="pulse-btn profile__all" disabled={busy !== null || notFollowed.length === 0} onClick={() => follow(notFollowed, true, "all")}>
              {notFollowed.length === 0 ? "Following all" : `Follow all (${notFollowed.length})`}
            </button>
          )}
        />
      </div>
      <p className="profile__hsub">From your Spotify top artists. Follow the ones you want alerts for.</p>
      {empty ? (
        <>
          <p className="profile__msg">
            {spotifyOutcome(spotifyParam) === "imported" || msg
              ? "None of your top Spotify artists are on Pulse yet. Here's what's on tonight."
              : "Connect Spotify and we'll find the artists you listen to. Until then, here's what's on tonight."}
          </p>
          {tonight === null && <p className="profile__msg" aria-busy="true">Loading tonight…</p>}
          {tonight?.length === 0 && <p className="profile__msg">Nothing listed for tonight yet.</p>}
          <ul className="profile__list">
            {tonight?.slice(0, 8).map((g) => (
              <li key={g.event.id}>
                <Link href={`/event/${g.event.id}`} className="profile__gig">
                  <span className="profile__gigmain">
                    <span className="profile__gigname">{g.venueName}</span>
                    <span className="profile__gigsub num">{hhmm(g.event.startsAt)} · {g.headliners.join(", ") || g.event.title}</span>
                  </span>
                  <RowChevron />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="profile__list">
          {profile.taste.map((t) => (
            <li key={t.artist.id} className="profile__row">
              <span className="profile__letter" aria-hidden="true">{(t.artist.photoUrl ?? artistPhoto(t.artist.id)) ? <img src={t.artist.photoUrl ?? artistPhoto(t.artist.id)} alt="" loading="lazy" /> : t.artist.name.trim().charAt(0).toUpperCase()}</span>
              <Link href={`/artist/${t.artist.id}`} className="profile__artist">{t.artist.name}</Link>
              <button type="button" className={t.following ? "pulse-btn pulse-btn--secondary pulse-btn--pill" : "pulse-btn pulse-btn--primary pulse-btn--pill"} aria-pressed={t.following} aria-label={`${t.following ? "Unfollow" : "Follow"} ${t.artist.name}`} disabled={busy !== null} onClick={() => follow([t.artist.id], !t.following, t.artist.id)}>
                {t.following ? <><Icon name="check" size={16} strokeWidth={2} draw={justFollowed.current.has(t.artist.id)} />Following</> : <><Icon name="plus" size={16} strokeWidth={2} />Follow</>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
