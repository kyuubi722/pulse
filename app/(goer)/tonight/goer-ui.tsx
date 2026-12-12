// Shared look for the goer list, event and venue pages (assets/design: Tonight, Event, Venue, VenueNoData).
import Link from "next/link";
import type { ReactNode } from "react";
import type { Level, SetRow, Source } from "@/lib/types";
import { levelLabel } from "@/components/map/labels";
import { Icon, LEVEL_LABEL, LevelBars, LevelLine } from "@/components/ui";
import { hhmm, startsIn } from "./format";

export { hhmm, startsIn } from "./format";

// Level with its source; blue disagree bars and wording when the venue and guests disagree.
export function Crowd({ level, source, lowConfidence = false, size = "sm" }: { level: Level | null; source: Source | null; lowConfidence?: boolean; size?: "sm" | "md" }) {
  if (lowConfidence && level) {
    return (
      <span className="ui-level glevel">
        <LevelBars level={level} lowConfidence size={size} />
        <span className="ui-level__word lv-disagree">Venue and guests disagree</span>
      </span>
    );
  }
  return <LevelLine level={level} source={source} size={size} className="glevel" />;
}

const OUTER = "M12 2.5c1.2 3.4 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.4 1.1-4 2.4-5.1.2 1.7 1 2.9 2.2 3.4-.7-3.6.2-6.6.9-8.9z";
const INNER = "M12 12.2c1 1.3 2.4 2.2 2.4 4.1a2.4 2.4 0 0 1-4.8 0c0-1.4.9-2.5 2.4-4.1z";

// The design's flame: it grows and brightens with the level; dashed outline when there is no data.
export function Flame({ level, box = 24 }: { level: Level | null; box?: number }) {
  const size = { packed: 24, busy: 20, warming: 17, quiet: 14 }[level ?? "warming"];
  return (
    <span aria-hidden="true" className="flame" style={{ width: box, height: box }}>
      <svg width={level ? size : 17} height={level ? size : 17} viewBox="0 0 24 24">
        {level === null && <path d={OUTER} fill="none" stroke="#7A7168" strokeWidth="1.8" strokeDasharray="2.5 2.5" />}
        {level === "quiet" && <path d={OUTER} fill="#6E625C" />}
        {level === "warming" && <><path d={OUTER} fill="#E8502A" /><path d={INNER} fill="#FF9A1F" /></>}
        {level === "busy" && <><path d={OUTER} fill="#FF9A1F" /><path d={INNER} fill="#FFE066" /></>}
        {level === "packed" && <>
          <path d={OUTER} fill="#FFE066" />
          <path d="M6.2 9.5c.7 1.6 2.3 2.6 2.3 4.6a2.4 2.4 0 0 1-4.6.6c-.3-1.9.8-3.6 2.3-5.2z" fill="#FFE066" />
          <path d={INNER} fill="#FFF8E1" />
        </>}
      </svg>
    </span>
  );
}

// Big level line at the top of the venue and event sheets (Venue / VenueNoData).
export function LevelRow({ level, source }: { level: Level | null; source: string }) {
  if (!level) {
    return (
      <div className="vlevel vlevel--none">
        <Flame level={null} box={28} />
        <span className="vlevel__none">Not enough data yet</span>
        <span className="gnote vlevel__why">no venue status, guest reports or people going yet</span>
      </div>
    );
  }
  return (
    <div className="vlevel">
      <span className="vlevel__main">
        <Flame level={level} />
        <span className={`vlevel__txt lv--${level}`}>{levelLabel[level]}</span>
      </span>
      {source && <span className="gnote">{source}</span>}
    </div>
  );
}

// Decorative strip of the design's map behind the sheet, with a way back to the real map.
export function MapStrip({ pin }: { pin?: { name: string; level: Level | null } }) {
  return (
    <div className="gmap">
      <svg aria-hidden="true" className="gmap__bg" viewBox="0 0 390 122" preserveAspectRatio="xMidYMid slice">
        <rect width="390" height="122" fill="#0E0D0B" />
        <g stroke="#1C1A17" strokeWidth="2" fill="none"><path d="M0 40 L390 110" /><path d="M60 0 L120 844" /><path d="M210 0 L190 844" /><path d="M330 0 L300 844" /></g>
        <g stroke="#26231F" strokeWidth="5" fill="none"><path d="M150 0 L160 844" /></g>
      </svg>
      <Link href="/map" aria-label="Back to map" className="gmap__back">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
      </Link>
      {pin && (
        <span aria-hidden="true" className={`gmap__pin lv-b--${pin.level ?? "none"}`}>
          <span className="gmap__dot"><Flame level={pin.level} /></span>
          <span className="gmap__label">
            <span className="gmap__name">{pin.name}</span>
            <span className={`gmap__lv lv--${pin.level ?? "none"}`}>{pin.level ? levelLabel[pin.level] : "no data yet"}</span>
          </span>
        </span>
      )}
    </div>
  );
}

export const Chevron = () => (
  <span className="vrow__chev"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg></span>
);

// Decorative map behind the event and venue sheets, copied from the design's street art; the pin shows the place and its level.
function MapArt() {
  return (
    <svg aria-hidden="true" className="pmap__art" viewBox="0 40 390 200" preserveAspectRatio="xMidYMid slice">
      <rect x="0" y="0" width="390" height="300" fill="#121214" />
      <path d="M300 -40 Q 340 60 395 80 L395 -40Z" fill="#141A16" />
      <g fill="#17171A">
        <rect x="8" y="70" width="50" height="40" rx="2" /><rect x="110" y="40" width="40" height="60" rx="2" /><rect x="178" y="96" width="40" height="40" rx="2" />
        <rect x="258" y="60" width="70" height="70" rx="2" /><rect x="352" y="120" width="40" height="60" rx="2" /><rect x="10" y="180" width="60" height="90" rx="2" />
        <rect x="104" y="190" width="40" height="50" rx="2" /><rect x="190" y="170" width="40" height="90" rx="2" /><rect x="330" y="190" width="50" height="40" rx="2" />
      </g>
      <g stroke="#1C1C1F" strokeWidth="2.5" fill="none"><path d="M0 60 L390 90" /><path d="M0 230 L390 210" /><path d="M30 0 L40 300" /><path d="M200 0 L190 300" /><path d="M290 0 L280 300" /></g>
      <g stroke="#212124" strokeWidth="6" fill="none" strokeLinecap="round"><path d="M-10 120 L120 170 L210 150 L400 230" /><path d="M70 -10 L95 260" /><path d="M240 -10 L220 300" /><path d="M340 -10 L310 300" /><path d="M0 280 L120 250 L250 270 L390 250" /></g>
      <g stroke="#2A2A2E" strokeWidth="10" fill="none" strokeLinecap="round"><path d="M160 -10 L150 300" /></g>
    </svg>
  );
}

export function PlaceMap({ name, level, lowConfidence = false, action }: { name: string; level: Level | null; lowConfidence?: boolean; action?: ReactNode }) {
  return (
    <div className="pmap">
      <MapArt />
      <div className="pmap__bar">
        <Link href="/map" aria-label="Back to map" className="pmap__btn press"><Icon name="back" size={20} /></Link>
        {action}
      </div>
      <span className="pmap__pin" aria-hidden="true">
        <span className="pmap__pill">
          <LevelBars level={level} lowConfidence={lowConfidence} size="md" />
          <span className="pmap__name">{name}</span>
          <span className="pmap__lv">{level ? LEVEL_LABEL[level] : "Not enough data yet"}</span>
        </span>
        <span className="pmap__tail" />
      </span>
      <span className="pmap__dot" aria-hidden="true" />
    </div>
  );
}

// Level line at the top of the sheet; with no data, the design's note under it.
export function PlaceLevel({ level, source, lowConfidence, side, noDataNote }: { level: Level | null; source: Source | null; lowConfidence: boolean; side?: ReactNode; noDataNote: string }) {
  return (
    <>
      <div className="plevel">
        <Crowd level={level} source={source} lowConfidence={lowConfidence} size="md" />
        {side}
      </div>
      {!level && <p className="pnote">{noDataNote}</p>}
    </>
  );
}

type NamedSet = SetRow & { artistName: string };

// "Now playing" and "Up next" side by side.
export function NowNext({ now, next, nowMs }: { now?: { name: string; set?: NamedSet }; next?: { name: string; set?: NamedSet }; nowMs: number }) {
  if (!now && !next) return null;
  return (
    <>
      <h2 className="sr">Now playing and up next</h2>
      <div className="pnow">
        {now && (
          <div className="pnow__cell">
            <span className="pnow__k pnow__k--live">Now playing</span>
            <span className="pnow__name">{now.name}</span>
            {now.set && <span className="pnow__meta">Until {hhmm(now.set.endsAt)}</span>}
          </div>
        )}
        {next && (
          <div className="pnow__cell">
            <span className="pnow__k">Up next</span>
            <span className="pnow__name">{next.name}</span>
            {next.set && <span className="pnow__meta">{hhmm(next.set.startsAt)} · {startsIn(next.set.startsAt, nowMs)}</span>}
          </div>
        )}
      </div>
    </>
  );
}

export function PlaceSection({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="ui-section psec"><h2 className="psec__h" id={id}>{title}</h2></div>
      {children}
    </section>
  );
}

// One set in a lineup: time, artist (links to the artist page), On now or a chevron.
export function LineupRow({ set }: { set: NamedSet }) {
  const live = set.status === "live";
  return (
    <Link href={`/artist/${set.artistId}`} className="lrow">
      <span className="lrow__time">{hhmm(set.startsAt)}–{hhmm(set.endsAt)}</span>
      <span className={live ? "lrow__name lrow__name--live" : "lrow__name"}>{set.artistName}</span>
      {live ? <span className="lrow__live">On now</span> : <span className="lrow__chev"><Icon name="chevronRight" size={18} /></span>}
    </Link>
  );
}
