"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Map as MlMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { EventListItem, MapVenue } from "@/lib/types";
import type { FollowedTonight } from "@/server/follows";
import { hhmm } from "@/components/artist/labels";
import { Icon } from "@/components/ui/Icon";
import { Avatar, Chip, RowChevron, SearchField, SectionHeader } from "@/components/ui/parts";
import { artistPhoto } from "@/components/ui/photos";
import { levelLabel } from "./labels";
import { BUCHAREST, eventItemByVenue, heatGeoJson, isHappeningNow, nearby } from "./mapData";
import { Pin } from "./Pin";
import { labelledPins } from "./pinLayout";
import { VenueSheet } from "./VenueSheet";
import { useRealtimeVenues } from "./useRealtimeVenues";
import "./map.css";

const STYLE = "https://tiles.openfreemap.org/styles/dark";

function tint(m: import("maplibre-gl").Map, c: (n: string) => string) {
  const set = (id: string, prop: Parameters<import("maplibre-gl").Map["setPaintProperty"]>[1], v: string) => { try { m.setPaintProperty(id, prop, v); } catch {} };
  for (const l of m.getStyle().layers ?? []) {
    const id = l.id;
    if (l.type === "background") set(id, "background-color", c("--map-land"));
    else if (l.type === "fill") {
      const v = id.includes("water") ? "--map-water" : id.includes("building") ? "--map-building" : id.startsWith("landuse") || id.startsWith("landcover") ? "--map-land-2" : "--map-land";
      set(id, "fill-color", c(v));
      if (id.includes("building")) set(id, "fill-outline-color", c("--map-road"));
    } else if (l.type === "line") {
      const v = id.includes("water") ? "--map-water" : /major|motorway|casing|runway/.test(id) ? "--map-road-major" : "--map-road";
      set(id, "line-color", c(v));
    } else if (l.type === "symbol") {
      set(id, "text-color", c("--map-label"));
      set(id, "text-halo-color", c("--map-land"));
    }
  }
}
const COMPACT = 44;

type Slot = { v: MapVenue; el: HTMLDivElement; marker: Marker };

// HTML markers have no collision: the selected and hottest venues get their name first; a pill that would cover
// another pin or label shrinks to its bars (tap still opens the sheet).
function relabel(m: MlMap, slots: Slot[], sel: string | null) {
  const rank = (v: MapVenue) => (v.venueId === sel ? 99 : v.level ? Object.keys(levelLabel).indexOf(v.level) : -1);
  const boxes = slots.map(({ v, el, marker }) => {
    delete el.dataset.compact;
    const p = m.project(marker.getLngLat());
    return { id: v.venueId, x: p.x, y: p.y, full: el.offsetWidth, compact: COMPACT, rank: rank(v) };
  });
  const shown = labelledPins(boxes);
  for (const { v, el } of slots) {
    if (!shown.has(v.venueId)) el.dataset.compact = "";
    el.style.zIndex = v.venueId === sel ? "3" : shown.has(v.venueId) ? "2" : "";
  }
}

export function MapView() {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const [created, setCreated] = useState(false); // map object exists: pins can be placed even if tiles fail
  const [ready, setReady] = useState(false); // style loaded: the heat layer can be added
  const [tilesFailed, setTilesFailed] = useState(false);
  const [venues, setVenues] = useState<MapVenue[] | null>(null);
  const [events, setEvents] = useState<Map<string, EventListItem>>(new Map());
  const [error, setError] = useState(false);
  const [now, setNow] = useState(false); // all venues by default; the chip narrows to what is on right now
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [followed, setFollowed] = useState<FollowedTonight[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const slotsRef = useRef<Slot[]>([]);
  const selRef = useRef<string | null>(null);
  const fitted = useRef(false);

  const load = useCallback(() => {
    Promise.all([fetch("/api/map-venues"), fetch("/api/discover")])
      .then(async ([a, b]) => { if (!a.ok || !b.ok) throw new Error(); return [await a.json(), await b.json()] as [MapVenue[], EventListItem[]]; })
      .then(([v, d]) => { setVenues(v); setEvents(eventItemByVenue(d)); setError(false); })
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
      m.on("zoomend", () => relabel(m, slotsRef.current, selRef.current));
      m.on("load", () => {
        setTilesFailed(false);
        const css = getComputedStyle(el.current!);
        const c = (n: string) => css.getPropertyValue(n).trim();
        tint(m, c);
        m.addSource("heat", { type: "geojson", data: heatGeoJson([]) });
        m.addLayer({
          id: "heat", type: "heatmap", source: "heat",
          paint: {
            "heatmap-weight": ["get", "w"], "heatmap-radius": 60, "heatmap-intensity": 0.8, "heatmap-opacity": 0.55,
            "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)", 0.3, c("--level-quiet"), 0.55, c("--level-warming"), 0.8, c("--level-busy"), 1, c("--level-packed")],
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
    slotsRef.current.forEach((s) => s.marker.remove());
    import("maplibre-gl").then((ml) => {
      if (!fitted.current && venues.length) { // show every tonight venue once, whatever the filter
        fitted.current = true;
        const b = new ml.LngLatBounds();
        venues.forEach((v) => b.extend([v.lng, v.lat]));
        m.fitBounds(b, { padding: { top: 60, bottom: 340, left: 70, right: 70 }, maxZoom: 14, duration: 0 });
      }
      const next = shown.map((v) => {
        const div = document.createElement("div");
        div.className = "pinwrap";
        return { v, el: div, marker: new ml.Marker({ element: div, anchor: "bottom" }).setLngLat([v.lng, v.lat]).addTo(m) };
      });
      slotsRef.current = next;
      setSlots(next);
    });
  // shown is derived from venues + now
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created, ready, venues, now, needle]);

  useLayoutEffect(() => {
    selRef.current = sel;
    if (map.current) relabel(map.current, slots, sel);
  }, [slots, sel]);

  const s = venues?.find((v) => v.venueId === sel);
  const close = s ? nearby(shown, s) : [];

  return (
    <div className="mapview">
      <div ref={el} className="mapview__map" />
      <h1 className="sr">Live map</h1>
      {slots.map(({ v, el: host }) => createPortal(<Pin v={v} selected={v.venueId === sel} onSelect={() => setSel(v.venueId)} />, host, v.venueId))}
      {s && (
        <button type="button" className="mapview__fab mapview__back press" aria-label="Close" onClick={() => setSel(null)}>
          <Icon name="back" size={20} />
        </button>
      )}
      {!ready && !tilesFailed && <p className="mapview__msg" role="status">Loading map…</p>}
      {tilesFailed && <p className="mapview__msg" role="alert">The map tiles could not load. Check your connection. Venues are still listed on Tonight.</p>}
      {error && <p className="mapview__msg" role="alert">Could not load venues. Try again in a moment.</p>}
      {!error && !venues && <p className="mapview__msg">Loading venues…</p>}
      {venues && shown.length === 0 && (needle
        ? <p className="mapview__msg">No venue or artist matches &ldquo;{q.trim()}&rdquo;.</p>
        : <p className="mapview__msg">Nothing happening right now. Turn off the filter to see tonight&apos;s venues.</p>)}
      {venues && (
        <div className="mapview__bottom">
          <button type="button" className="mapview__fab mapview__locate press" aria-label="Center map on my location"
            onClick={() => navigator.geolocation?.getCurrentPosition((p) => map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 14 }), () => {})}>
            <Icon name="locate" size={20} />
          </button>
          {s ? (
            <VenueSheet v={s} item={events.get(s.venueId)} close={close} onPick={setSel} />
          ) : (
            <div className="mapview__card mapview__panel">
              <div className="mapview__handle" aria-hidden="true" />
              <SearchField id="map-q" label="Search venues or artists" placeholder="Search venues or artists" value={q} onChange={(e) => { setQ(e.target.value); setSel(null); }} />
              <div className="ui-chips mapview__chips">
                <Chip pressed={now} onClick={() => { setNow(!now); setSel(null); }}>
                  <Icon name="clock" size={16} />
                  Happening now
                </Chip>
              </div>
              {followed.length > 0 ? <>
                <div className="mapview__sec">
                  <SectionHeader id="map-yat" title="Your artists tonight" action={
                    <Link className="ui-section__action" href="/tonight">All {venues.length} venues tonight<Icon name="chevronRight" size={16} /></Link>
                  } />
                </div>
                {followed.slice(0, 2).map((g) => (
                  <Link key={g.artistId} className="ui-row mapview__dj" href={`/artist/${g.artistId}`}>
                    <Avatar name={g.artistName} photo={artistPhoto(g.artistId)} />
                    <span className="ui-row__main">
                      <span className="mapview__djname">{g.artistName}</span>
                      <span className="mapview__djwhen">
                        {g.live ? <span className="mapview__live">On stage now</span> : `Starts ${hhmm(g.startsAt)}`} · {g.venueName}
                      </span>
                    </span>
                    <RowChevron />
                  </Link>
                ))}
              </> : (
                <Link className="mapview__all" href="/tonight">
                  <span>All {venues.length} venues tonight</span>
                  <Icon name="chevronRight" size={18} />
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
