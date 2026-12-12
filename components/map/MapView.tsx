"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { EventListItem, Level, MapVenue, Trend } from "@/lib/types";
import type { FollowedTonight } from "@/server/follows";
import { hhmm } from "@/components/artist/labels";
import { levelLabel, sourceLabel } from "./labels";
import { BUCHAREST, eventByVenue, heatGeoJson, isHappeningNow, nearby } from "./mapData";
import { useRealtimeVenues } from "./useRealtimeVenues";
import { levelShift } from "./motion";
import { Icon } from "@/components/ui/Icon";
import "./map.css";

const STYLE = "https://tiles.openfreemap.org/styles/dark";
// Trend arrows drawn like components/ui/Icon (1.8 stroke, round caps); a flat trend gets no arrow.
const ARROW: Record<Trend, string> = {
  up: `<svg class="pin__trend" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  down: `<svg class="pin__trend" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>`,
  flat: "",
};

// Flame from the design: grows and gains inner flames as the level rises; dashed outline when there is no data.
const OUTER = "M12 2.5c1.2 3.4 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.4 1.1-4 2.4-5.1.2 1.7 1 2.9 2.2 3.4-.7-3.6.2-6.6.9-8.9z";
const SIDE = "M6.2 9.5c.7 1.6 2.3 2.6 2.3 4.6a2.4 2.4 0 0 1-4.6.6c-.3-1.9.8-3.6 2.3-5.2z";
const INNER = "M12 12.2c1 1.3 2.4 2.2 2.4 4.1a2.4 2.4 0 0 1-4.8 0c0-1.4.9-2.5 2.4-4.1z";
const FLAME: Record<Level, [number, [string, string][]]> = {
  quiet: [14, [[OUTER, "--p-quiet"]]],
  warming: [17, [[OUTER, "--p-warming"], [INNER, "--p-busy"]]],
  busy: [20, [[OUTER, "--p-busy"], [INNER, "--p-packed"]]],
  packed: [24, [[OUTER, "--p-packed"], [SIDE, "--p-packed"], [INNER, "--p-core"]]],
};
function flame(level: Level | null): string {
  if (!level) return `<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="${OUTER}" style="fill:none;stroke:var(--p-outline);stroke-width:1.8;stroke-dasharray:2.5 2.5"/></svg>`;
  const [size, paths] = FLAME[level];
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths.map(([d, c]) => `<path d="${d}" style="fill:var(${c})"/>`).join("")}</svg>`;
}

// HTML markers have no collision: hottest venues get their name first, a label that would cover another pin or label is hidden (tap still opens the sheet).
function relabel(m: MlMap, pins: [Marker, MapVenue][]) {
  const rank = (v: MapVenue) => (v.level ? Object.keys(levelLabel).indexOf(v.level) : -1);
  const boxes = pins.map(([k, v]) => { const p = m.project(k.getLngLat()); return { v, x: p.x - 18, y: p.y - 22, el: k.getElement() }; });
  const taken: { v: MapVenue; x: number; y: number; w: number; h: number }[] = [];
  const hit = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const b of [...boxes].sort((a, c) => rank(c.v) - rank(a.v))) {
    const txt = b.el.querySelector<HTMLElement>(".pin__txt")!;
    txt.hidden = false;
    const box = { v: b.v, x: b.x + 36, y: b.y, w: b.el.offsetWidth - 36, h: 44 };
    txt.hidden = taken.some((t) => hit(box, t));
    b.el.style.zIndex = txt.hidden ? "" : "1"; // a shown label sits above neighbouring dots
    if (!txt.hidden) taken.push(box);
    taken.push({ v: b.v, x: b.x, y: b.y, w: 36, h: 44 });
  }
}

export function MapView() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const [created, setCreated] = useState(false); // map object exists: pins can be placed even if tiles fail
  const [ready, setReady] = useState(false); // style loaded: the heat layer can be added
  const [tilesFailed, setTilesFailed] = useState(false);
  const [venues, setVenues] = useState<MapVenue[] | null>(null);
  const [events, setEvents] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState(false);
  const [now, setNow] = useState(false); // all venues by default; the chip narrows to what is on right now
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [followed, setFollowed] = useState<FollowedTonight[]>([]);
  const pins = useRef<[Marker, MapVenue][]>([]);
  const lastLevel = useRef(new Map<string, Level | null>());
  const fitted = useRef(false);

  const load = useCallback(() => {
    Promise.all([fetch("/api/map-venues"), fetch("/api/discover")])
      .then(async ([a, b]) => { if (!a.ok || !b.ok) throw new Error(); return [await a.json(), await b.json()] as [MapVenue[], EventListItem[]]; })
      .then(([v, d]) => { setVenues(v); setEvents(eventByVenue(d)); setError(false); })
      .catch(() => setError(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    fetch("/api/follow/tonight").then((r) => (r.ok ? r.json() : [])).then((d) => Array.isArray(d) && setFollowed(d)).catch(() => {});
  }, []);
  useRealtimeVenues(load);

  useEffect(() => {
    let dead = false;
    import("maplibre-gl").then((ml) => {
      if (dead || !el.current) return;
      ml.setWorkerUrl(`${window.location.origin}/api/venues/maplibre/maplibre-gl-worker.mjs`);
      const m = new ml.Map({ container: el.current, style: STYLE, center: BUCHAREST, zoom: 12.3, attributionControl: { compact: true } });
      setCreated(true);
      m.on("error", (e) => { if ((e as { sourceId?: string }).sourceId || !m.isStyleLoaded()) setTilesFailed(true); }); // missing sprite images also raise "error"; ignore those
      m.on("zoomend", () => relabel(m, pins.current));
      m.on("load", () => {
        setTilesFailed(false);
        const css = getComputedStyle(el.current!);
        const c = (n: string) => css.getPropertyValue(n).trim();
        m.addSource("heat", { type: "geojson", data: heatGeoJson([]) });
        m.addLayer({
          id: "heat", type: "heatmap", source: "heat",
          paint: {
            "heatmap-weight": ["get", "w"], "heatmap-radius": 60, "heatmap-intensity": 0.8, "heatmap-opacity": 0.55,
            "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)", 0.3, c("--p-quiet"), 0.55, c("--p-warming"), 0.8, c("--p-busy"), 1, c("--p-packed")],
          },
        });
        setReady(true);
      });
      map.current = m;
    });
    return () => { dead = true; map.current?.remove(); map.current = null; setReady(false); setCreated(false); };
  }, []);

  const needle = q.trim().toLowerCase();
  const shown = venues?.filter((v) => (!now || isHappeningNow(v)) && (!needle || [v.name, v.nowPlaying, v.upNext].some((t) => t?.toLowerCase().includes(needle)))) ?? [];

  useEffect(() => {
    const m = map.current;
    if (!m || !created || !venues) return;
    (m.getSource("heat") as import("maplibre-gl").GeoJSONSource | undefined)?.setData(heatGeoJson(shown));
    markers.current.forEach((k) => k.remove());
    import("maplibre-gl").then((ml) => {
      if (!fitted.current && venues.length) { // show every tonight venue once, whatever the filter
        fitted.current = true;
        const b = new ml.LngLatBounds();
        venues.forEach((v) => b.extend([v.lng, v.lat]));
        m.fitBounds(b, { padding: { top: 120, bottom: 290, left: 40, right: 140 }, maxZoom: 14, duration: 0 });
      }
      markers.current = shown.map((v) => {
        const b = document.createElement("button");
        b.type = "button";
        const shift = levelShift(lastLevel.current.get(v.venueId), v.level);
        lastLevel.current.set(v.venueId, v.level);
        b.className = `pin ${v.level ? `pin--${v.level}` : "pin--none"}${v.lowConfidence ? " pin--low" : ""}${shift ? ` pin--${shift}` : ""}`;
        b.setAttribute("aria-label", `${v.name}, ${v.level ? levelLabel[v.level] : "Not enough data yet"}`);
        b.innerHTML = `<span class="pin__dot">${flame(v.level)}</span><span class="pin__txt" aria-hidden="true"><span class="pin__name"></span><span class="pin__lvl"></span></span>`;
        b.querySelector(".pin__name")!.textContent = v.name; // textContent: venue names are data, never HTML
        const lvl = b.querySelector(".pin__lvl")!;
        lvl.textContent = v.level ? levelLabel[v.level] : "No data yet";
        if (v.level) lvl.insertAdjacentHTML("beforeend", ARROW[v.trend]); // fixed markup, no data in it
        b.onclick = () => setSel(v.venueId);
        return new ml.Marker({ element: b, anchor: "left", offset: [-18, 0] }).setLngLat([v.lng, v.lat]).addTo(m);
      });
      pins.current = markers.current.map((k, i) => [k, shown[i]]);
      relabel(m, pins.current);
    });
  // shown is derived from venues + now
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created, ready, venues, now, needle]);

  const s = venues?.find((v) => v.venueId === sel);
  const eventId = s && events.get(s.venueId);
  const close = s ? nearby(shown, s) : [];

  return (
    <div className="pulse mapview">
      <div ref={el} className="mapview__map" />
      <div className="mapview__top">
        <h1 className="sr">Live map</h1>
        <div className="mapview__row">
          <div className="mapview__search">
            <label className="sr" htmlFor="map-q">Search venues or DJs</label>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6" /><path d="M20 20l-4-4" /></svg>
            <input id="map-q" type="search" placeholder="Venue or DJ" value={q} onChange={(e) => { setQ(e.target.value); setSel(null); }} />
          </div>
          <button type="button" className="chip" aria-pressed={now} onClick={() => { setNow(!now); setSel(null); }}>Happening now</button>
        </div>
        {venues && <span className="mapview__sub">Bucharest · {shown.length} {now ? "on now" : "tonight"}</span>}
      </div>
      {!ready && !tilesFailed && <p className="state mapview__msg" role="status">Loading map…</p>}
      {tilesFailed && <p className="state mapview__msg" role="alert">The map tiles could not load. Check your connection. Venues are still listed on Tonight.</p>}
      {error && <p className="state mapview__msg" role="alert">Could not load venues. Try again in a moment.</p>}
      {!error && !venues && <p className="state mapview__msg">Loading venues…</p>}
      {venues && shown.length === 0 && (needle
        ? <p className="state mapview__msg">No venue or DJ matches &ldquo;{q.trim()}&rdquo;.</p>
        : <p className="state mapview__msg">Nothing happening right now. Turn off the filter to see tonight&apos;s venues.</p>)}
      {s && (
        <div key={s.venueId} className="sheet" role="dialog" aria-label={s.name}>
          <div className="mapview__handle" aria-hidden="true" />
          <button type="button" className="sheet__x" aria-label="Close" onClick={() => setSel(null)}><Icon name="close" size={22} /></button>
          <div className="card__venue">{s.name}</div>
          <p className={`event__level ${s.level ? `level--${s.level}` : "level--none"}`}>
            {s.level ? levelLabel[s.level] : "Not enough data yet"}
            {s.source && <span className="card__src"> · {sourceLabel(s.source)}</span>}
          </p>
          {s.lowConfidence && <p className="card__line">Sources disagree, so treat this level with care.</p>}
          <p className="card__line">{s.goingCount} going{s.nowPlaying ? ` · On now: ${s.nowPlaying}` : ""}{s.upNext ? ` · Up next: ${s.upNext}` : ""}</p>
          {close.length > 0 && (
            <p className="card__line">Also close by:{" "}
              {close.map((o) => <button key={o.venueId} type="button" className="chip chip--sm" onClick={() => setSel(o.venueId)}>{o.name}</button>)}
            </p>
          )}
          <div className="event__actions">
            {eventId && <Link className="btn" href={`/event/${eventId}`}>Open event</Link>}
            <Link className="btn btn--ghost" href={`/venue/${s.venueId}`}>Venue page</Link>
          </div>
        </div>
      )}
      {!s && venues && (
        <div className="mapview__panel">
          <button type="button" className="mapview__locate" aria-label="Center map on my location"
            onClick={() => navigator.geolocation?.getCurrentPosition((p) => map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 14 }), () => {})}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
          </button>
          <div className="mapview__handle" aria-hidden="true" />
          {followed.length > 0 && <>
            <h2 className="mapview__h2">Followed DJs tonight</h2>
            {followed.slice(0, 2).map((g) => (
              <Link key={g.artistId} className="mapview__dj" href={`/artist/${g.artistId}`}>
                <span className="mapview__djname">{g.artistName}</span>
                <span className={g.live ? "mapview__djwhen mapview__djwhen--live" : "mapview__djwhen"}>{g.venueName} · {g.live ? "On now" : hhmm(g.startsAt)}</span>
              </Link>
            ))}
          </>}
          <Link className="mapview__all" href="/tonight">
            <span>All {venues.length} venues tonight</span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
          </Link>
        </div>
      )}
    </div>
  );
}
