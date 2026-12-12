import type { MapVenue } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { LevelBars } from "@/components/ui/Level";
import { levelLabel, pinLabel } from "./labels";

// Map pin from assets/design/Main.dc.html: dark pill with bars, name and level word over a pointer; light when selected.
export function Pin({ v, selected, onSelect }: { v: MapVenue; selected: boolean; onSelect: () => void }) {
  const tone = !v.level ? "none" : v.lowConfidence ? "disagree" : v.level;
  return (
    <button type="button" className="pin press" data-tone={tone} data-selected={selected || undefined} aria-label={pinLabel(v, selected)} onClick={onSelect}>
      <span className="pin__pill">
        <LevelBars level={v.level} lowConfidence={v.lowConfidence} size={selected ? "md" : "sm"} />
        <span className="pin__txt">
          <span className="pin__name">{v.name}</span>
          {v.level && !v.lowConfidence && <span className={`pin__lvl lv-${v.level}`}>{levelLabel[v.level]}</span>}
        </span>
        {v.level && v.trend !== "flat" && (
          <span className={`pin__trend lv-${v.lowConfidence ? "disagree" : v.level}`}>
            <Icon name={v.trend === "up" ? "arrowUp" : "arrowDown"} size={selected ? 14 : 12} strokeWidth={2.4} />
          </span>
        )}
      </span>
      <span className="pin__tip" aria-hidden="true" />
    </button>
  );
}
