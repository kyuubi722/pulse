"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventListItem } from "@/lib/types";
import { GENRES, discoverQuery, type TonightFilters } from "@/components/map/labels";
import { FollowedTonightStrip } from "@/components/artist/FollowedTonightStrip";
import { useRealtimeVenues } from "@/components/map/useRealtimeVenues";
import { Chip, Icon, ScreenTitle, SearchField, SectionHeader, venuePhoto } from "@/components/ui";
import { Crowd } from "./goer-ui";
import { entryLine, shortTitle, startLabel } from "./format";
import "../goer.css";

const AGES = [16, 18];
const genreLabel = (g: string) => g.charAt(0).toUpperCase() + g.slice(1).replace("_", " ");

// A native select dressed as a chip: the visible chip shows the choice, the select on top takes the tap.
function SelectChip({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const current = options.find((o) => o.value === value);
  return (
    <span className="tchip-select">
      <span className="ui-chip" data-on={value !== ""} aria-hidden="true">
        {current && value !== "" ? current.label : label}
        <Icon name="chevronDown" size={14} />
      </span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </span>
  );
}

// Optional until /api/discover sends it (EventListItem has no lowConfidence yet).
const lowConfidence = (i: EventListItem) => (i as EventListItem & { lowConfidence?: boolean }).lowConfidence === true;

function EventRow({ i, nowMs }: { i: EventListItem; nowMs: number }) {
  return (
    <Link href={`/event/${i.event.id}`} className="trow">
      <span className="ui-thumb" aria-hidden="true">{venuePhoto(i.venueId) && <img src={venuePhoto(i.venueId)} alt="" loading="lazy" />}</span>
      <span className="trow__main">
        <span className="trow__head">
          <span className="trow__title">{shortTitle(i.event.title, i.venueName)}</span>
        </span>
        <span className="trow__meta">{i.venueName} · {entryLine(i.event.entry, i.event.minAge)}</span>
        <Crowd level={i.level} source={i.source} lowConfidence={lowConfidence(i)} />
        <span className="trow__meta">
          {i.nowPlaying ? (
            <><span className="trow__live">On now</span> <span className="trow__who">{i.nowPlaying}</span></>
          ) : (
            <><span className={Date.parse(i.event.startsAt) > nowMs ? "trow__start" : "trow__since"}>{startLabel(i.event.startsAt, nowMs)}</span>{i.headliners[0] && <> <span className="trow__who">{i.headliners[0]}</span></>}</>
          )}
          {" · "}{i.goingCount} going
        </span>
        {i.tasteMatches.length > 0 && (
          <span className="trow__taste"><span className="trow__match">Matches your taste</span> · {i.tasteMatches.join(", ")}</span>
        )}
      </span>
    </Link>
  );
}

export function TonightList({ dateLabel, nowIso }: { dateLabel: string; nowIso: string }) {
  const [f, setF] = useState<TonightFilters>({});
  const [forYou, setForYou] = useState(false);
  const [items, setItems] = useState<EventListItem[] | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0); // bumped by realtime to refetch
  useRealtimeVenues(() => setTick((t) => t + 1));
  const set = (p: Partial<TonightFilters>) => setF((o) => ({ ...o, ...p }));
  const nowMs = Date.parse(nowIso);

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
    <div className="tonight">
      <ScreenTitle title="Tonight" sub={`${dateLabel} · Bucharest`} />
      <div className="tonight__search">
        <SearchField id="tonight-q" label="Search venue or artist" placeholder="Search venue or artist"
          value={f.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
      </div>
      <div className="ui-chips tonight__chips" role="group" aria-label="Filters">
        <Chip pressed={forYou} onClick={() => setForYou(!forYou)}><Icon name="user" size={16} />For you</Chip>
        <Chip pressed={f.entry === "free"} onClick={() => set({ entry: f.entry === "free" ? undefined : "free" })}>Free</Chip>
        <Chip pressed={f.entry === "ticketed"} onClick={() => set({ entry: f.entry === "ticketed" ? undefined : "ticketed" })}>Ticketed</Chip>
        <SelectChip label="Age" value={f.maxMinAge === undefined ? "" : String(f.maxMinAge)}
          options={[{ value: "", label: "Any age" }, ...AGES.map((a) => ({ value: String(a), label: `Age ${a} and under` }))]}
          onChange={(v) => set({ maxMinAge: v === "" ? undefined : Number(v) })} />
        <SelectChip label="Genre" value={f.tag ?? ""}
          options={[{ value: "", label: "Any genre" }, ...GENRES.map((g) => ({ value: g, label: genreLabel(g) }))]}
          onChange={(v) => set({ tag: v === "" ? undefined : v })} />
      </div>

      <FollowedTonightStrip />

      <section className="tonight__events" aria-labelledby="tonight-events">
        <SectionHeader id="tonight-events" title="Events" />
        {error && <p className="tonight__state" role="alert">Could not load events. Try again in a moment.</p>}
        {!error && shown && shown.length === 0 && <p className="tonight__state">{forYou ? "No events match your taste yet." : "Nothing matches these filters."}</p>}
        <div className="tonight__list">
          {!error && !shown && [0, 1, 2, 3].map((n) => (
            <div key={n} className="trow trow--skeleton" aria-hidden="true">
              <span className="ui-thumb pulse-skeleton" />
              <span className="trow__main"><span className="pulse-skeleton" style={{ width: "60%", height: 18 }} /><span className="pulse-skeleton" style={{ width: "80%", height: 14 }} /></span>
            </div>
          ))}
          {shown?.map((i) => <EventRow key={i.event.id} i={i} nowMs={nowMs} />)}
        </div>
      </section>
    </div>
  );
}
