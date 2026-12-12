"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { EventListItem, MapVenue } from "@/lib/types";
import { levelLabel, sourceLabel } from "./labels";
import { BUCHAREST, eventByVenue, heatGeoJson, isHappeningNow, nearby } from "./mapData";
import { useRealtimeVenues } from "./useRealtimeVenues";
import "./map.css";

const STYLE = "https://tiles.openfreemap.org/styles/dark";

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
  const fitted = useRef(false);

  const load = useCallback(() => {
    Promise.all([fetch("/api/map-venues"), fetch("/api/discover")])
      .then(async ([a, b]) => { if (!a.ok || !b.ok) throw new Error(); return [await a.json(), await b.json()] as [MapVenue[], EventListItem[]]; })
      .then(([v, d]) => { setVenues(v); setEvents(eventByVenue(d)); setError(false); })
      .catch(() => setError(true));
  }, []);
  useEffect(load, [load]);
  useRealtimeVenues(load);

  useEffect(() => {
    let dead = false;
    import("maplibre-gl").then((ml) => {
      if (dead || !el.current) return;
      ml.setWorkerUrl(`${window.location.origin}/api/venues/maplibre/maplibre-gl-worker.mjs`);
      const m = new ml.Map({ container: el.current, style: STYLE, center: BUCHAREST, zoom: 12.3, attributionControl: { compact: true } });
      setCreated(true);
      m.on("error", (e) => { if ((e as { sourceId?: string }).sourceId || !m.isStyleLoaded()) setTilesFailed(true); }); // missing sprite images also raise "error"; ignore those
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

  const shown = venues?.filter((v) => !now || isHappeningNow(v)) ?? [];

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
        m.fitBounds(b, { padding: { top: 90, bottom: 130, left: 50, right: 50 }, maxZoom: 14, duration: 0 });
      }
      markers.current = shown.map((v) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `pin ${v.level ? `pin--${v.level}` : "pin--none"}${v.lowConfidence ? " pin--low" : ""}`;
        b.setAttribute("aria-label", `${v.name}, ${v.level ? levelLabel[v.level] : "Not enough data yet"}`);
        b.innerHTML = "<span></span>";
        b.onclick = () => setSel(v.venueId);
        return new ml.Marker({ element: b }).setLngLat([v.lng, v.lat]).addTo(m);
      });
    });
  // shown is derived from venues + now
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created, ready, venues, now]);

  const s = venues?.find((v) => v.venueId === sel);
  const eventId = s && events.get(s.venueId);
  const close = s ? nearby(shown, s) : [];

  return (
    <div className="pulse mapview">
      <div ref={el} className="mapview__map" />
      <div className="mapview__top">
        <h1 className="pulse__title mapview__h">Live map</h1>
        <button type="button" className="chip" aria-pressed={now} onClick={() => { setNow(!now); setSel(null); }}>Happening now</button>
      </div>
      {!ready && !tilesFailed && <p className="state mapview__msg" role="status">Loading map…</p>}
      {tilesFailed && <p className="state mapview__msg" role="alert">The map tiles could not load. Check your connection. Venues are still listed on Tonight.</p>}
      {error && <p className="state mapview__msg" role="alert">Could not load venues. Try again in a moment.</p>}
      {!error && !venues && <p className="state mapview__msg">Loading venues…</p>}
      {venues && shown.length === 0 && <p className="state mapview__msg">Nothing happening right now. Turn off the filter to see tonight&apos;s venues.</p>}
      {s && (
        <div className="sheet" role="dialog" aria-label={s.name}>
          <button type="button" className="sheet__x" aria-label="Close" onClick={() => setSel(null)}>×</button>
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
    </div>
  );
}
