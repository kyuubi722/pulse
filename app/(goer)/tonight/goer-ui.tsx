// Shared look for the goer list, event and venue pages, ported from assets/design (GoerList, Venue, VenueNoData).
import Link from "next/link";
import type { Level } from "@/lib/types";
import { levelLabel } from "@/components/map/labels";

import type { Source } from "@/lib/types";
import { LevelBars, LevelLine } from "@/components/ui";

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
