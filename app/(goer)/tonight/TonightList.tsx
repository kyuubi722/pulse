"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventListItem } from "@/lib/types";
import { GENRES, discoverQuery, levelLabel, sourceLabel, type TonightFilters } from "@/components/map/labels";
import { FollowedTonightStrip } from "@/components/artist/FollowedTonightStrip";
import { useRealtimeVenues } from "@/components/map/useRealtimeVenues";
import "@/components/map/map.css";

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

export function TonightList() {
  const [f, setF] = useState<TonightFilters>({});
  const [forYou, setForYou] = useState(false);
  const [items, setItems] = useState<EventListItem[] | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0); // bumped by realtime to refetch
  useRealtimeVenues(() => setTick((t) => t + 1));
  const set = (p: Partial<TonightFilters>) => setF((o) => ({ ...o, ...p }));

  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/discover?${discoverQuery(f)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d: EventListItem[]) => { setItems(d); setError(false); })
        .catch((e) => { if (e?.name !== "AbortError") setError(true); });
    }, 250); // debounce typing in the search box
    return () => { clearTimeout(t); ctl.abort(); };
  }, [f, tick]);

  const shown = items && (forYou ? items.filter((i) => i.tasteMatches.length > 0) : items);

  return (
    <section className="pulse">
      <h1 className="pulse__title">Tonight</h1>
      <span className="pulse__sub">bucharest</span>
      <FollowedTonightStrip />
      <input className="search" type="search" aria-label="Search venue or artist" placeholder="Search venue or artist"
        value={f.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
      <div className="chips" role="group" aria-label="Filters">
        <Chip on={forYou} onClick={() => setForYou(!forYou)}>For you</Chip>
        <Chip on={f.entry === "free"} onClick={() => set({ entry: f.entry === "free" ? undefined : "free" })}>Free</Chip>
        <Chip on={f.entry === "ticketed"} onClick={() => set({ entry: f.entry === "ticketed" ? undefined : "ticketed" })}>Ticketed</Chip>
        <Chip on={f.maxMinAge === 16} onClick={() => set({ maxMinAge: f.maxMinAge === 16 ? undefined : 16 })}>Age 16 and under</Chip>
        <Chip on={f.maxMinAge === 18} onClick={() => set({ maxMinAge: f.maxMinAge === 18 ? undefined : 18 })}>Age 18 and under</Chip>
      </div>
      <div className="chips" role="group" aria-label="Genre">
        {GENRES.map((g) => <Chip key={g} on={f.tag === g} onClick={() => set({ tag: f.tag === g ? undefined : g })}>{g.replace("_", " ")}</Chip>)}
      </div>

      {error && <p className="state" role="alert">Could not load events. Try again in a moment.</p>}
      {!error && !shown && [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" aria-hidden="true" />)}
      {!error && shown && shown.length === 0 && <p className="state">{forYou ? "No events match your taste yet." : "Nothing matches these filters."}</p>}
      <div className="cards">
        {shown?.map((i) => (
          <Link key={i.event.id} href={`/event/${i.event.id}`} className="card">
            <span className="card__venue">{i.venueName}</span>
            <span className={`card__level ${i.level ? `level--${i.level}` : "level--none"}`}>{i.level ? levelLabel[i.level] : "Not enough data yet"}</span>
            <span className="card__line">
              {i.nowPlaying && <span className="badge badge--live">On now: {i.nowPlaying}</span>}
              {i.headliners.join(", ") || i.event.title}
            </span>
            <span className="card__src">{sourceLabel(i.source)}</span>
            <span className="card__line">
              {hhmm(i.event.startsAt)} · {i.event.entry === "free" ? "Free" : "Ticketed"}{i.event.minAge ? ` · ${i.event.minAge}+` : ""}
            </span>
            <span className="card__src">{i.goingCount} going</span>
            {i.tasteMatches.length > 0 && <span className="card__line"><span className="badge badge--taste">Matches your taste</span>{i.tasteMatches.join(", ")}</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}
