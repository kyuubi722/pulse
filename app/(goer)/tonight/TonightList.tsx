"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventListItem } from "@/lib/types";
import { GENRES, discoverQuery, levelLabel, sourceLabel, type TonightFilters } from "@/components/map/labels";
import { FollowedTonightStrip } from "@/components/artist/FollowedTonightStrip";
import { useRealtimeVenues } from "@/components/map/useRealtimeVenues";
import { Flame, MapStrip, hhmm } from "./goer-ui";
import "../goer.css";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="gchip" aria-pressed={on} onClick={onClick}>{children}</button>;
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
    <div className="goer">
      <MapStrip />
      <section className="gsheet">
        <div className="gsheet__handle" aria-hidden="true" />
        <h1 className="gh1">Tonight</h1>
        <span className="gsub">Bucharest</span>
        <FollowedTonightStrip />
        <input className="gsearch" type="search" aria-label="Search venue or artist" placeholder="Search venue or artist"
          value={f.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        <div className="gchips" role="group" aria-label="Filters">
          <Chip on={forYou} onClick={() => setForYou(!forYou)}>For you</Chip>
          <Chip on={f.entry === "free"} onClick={() => set({ entry: f.entry === "free" ? undefined : "free" })}>Free</Chip>
          <Chip on={f.entry === "ticketed"} onClick={() => set({ entry: f.entry === "ticketed" ? undefined : "ticketed" })}>Ticketed</Chip>
          <Chip on={f.maxMinAge === 16} onClick={() => set({ maxMinAge: f.maxMinAge === 16 ? undefined : 16 })}>Age 16 and under</Chip>
          <Chip on={f.maxMinAge === 18} onClick={() => set({ maxMinAge: f.maxMinAge === 18 ? undefined : 18 })}>Age 18 and under</Chip>
        </div>
        <div className="gchips" role="group" aria-label="Genre">
          {GENRES.map((g) => <Chip key={g} on={f.tag === g} onClick={() => set({ tag: f.tag === g ? undefined : g })}>{g.replace("_", " ")}</Chip>)}
        </div>

        {error && <p className="gstate" role="alert">Could not load events. Try again in a moment.</p>}
        {!error && shown && shown.length === 0 && <p className="gstate">{forYou ? "No events match your taste yet." : "Nothing matches these filters."}</p>}
        <div className="gcards">
          {!error && !shown && [0, 1, 2, 3].map((i) => <div key={i} className="gskeleton" aria-hidden="true" />)}
          {shown?.map((i) => (
            <Link key={i.event.id} href={`/event/${i.event.id}`} className="gcard">
              <span className="gcard__name">{i.venueName}</span>
              <span className="gcard__level">
                <Flame level={i.level} />
                <span className={`gcard__lvtxt lv--${i.level ?? "none"}`}>{i.level ? levelLabel[i.level] : "no data yet"}</span>
              </span>
              <span className="gcard__line">{i.nowPlaying ? `${i.nowPlaying} · on now` : i.headliners.join(", ") || i.event.title}</span>
              <span className={i.level ? "gcard__side" : "gcard__side gcard__side--none"}>{i.level ? sourceLabel(i.source) : "not enough data"}</span>
              <span className="gcard__line">
                {hhmm(i.event.startsAt)} · {i.event.entry === "free" ? "Free" : "Ticketed"}{i.event.minAge ? ` · ${i.event.minAge}+` : ""}
              </span>
              <span className="gcard__side">{i.goingCount} going</span>
              {i.tasteMatches.length > 0 && <span className="gcard__wide gcard__line"><span className="gbadge">Matches your taste</span>{i.tasteMatches.join(", ")}</span>}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
