import type { Level, Source } from "@/lib/types";
import { barStates } from "./levelBars";

export const LEVEL_LABEL: Record<Level, string> = { quiet: "Quiet", warming: "Warming", busy: "Busy", packed: "Packed" };

// Fixed source labels (APP.md, devArt.md).
export const SOURCE_LABEL: Record<Source, string> = {
  venue: "Venue says",
  guests: "Guests say",
  both: "Venue says + Guests say",
  going: "People going",
};

const COLOR: Record<Level, string> = {
  quiet: "var(--level-quiet)",
  warming: "var(--level-warming)",
  busy: "var(--level-busy)",
  packed: "var(--level-packed)",
};

// Signal bars from assets/design: 14 x 12 in rows, 17 x 15 in pins and headers.
export function LevelBars({ level, lowConfidence = false, size = "sm" }: { level: Level | null; lowConfidence?: boolean; size?: "sm" | "md" }) {
  const [w, h] = size === "md" ? [17, 15] : [14, 12];
  const bars = barStates(level, lowConfidence);
  return (
    <svg className="ui-bars" aria-hidden="true" width={w} height={h} viewBox="0 0 14 12">
      {bars.map((b, i) => {
        const x = i * 4;
        const bh = 4.8 + i * 2.4;
        if (b === "dash")
          return <rect key={i} x={x + 0.5} y={12 - bh + 0.5} width={1} height={bh - 1} rx={1} fill="none" stroke="var(--fg-subtle)" strokeWidth={1} strokeDasharray="1.5 1.5" />;
        const fill = b === "info" ? "var(--level-disagree)" : b === "on" && level ? COLOR[level] : "var(--line-strong)";
        return <rect key={i} x={x} y={12 - bh} width={2} height={bh} rx={1} fill={fill} />;
      })}
    </svg>
  );
}

// "[bars] Packed · Guests say", or "Not enough data yet". The word carries the level colour.
export function LevelLine({
  level,
  source,
  lowConfidence = false,
  size = "sm",
  className,
}: {
  level: Level | null;
  source?: Source | null;
  lowConfidence?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span className={className ? `ui-level ${className}` : "ui-level"}>
      <LevelBars level={level} lowConfidence={lowConfidence} size={size} />
      {level ? (
        <span>
          <span className={`ui-level__word lv-${level}`}>{LEVEL_LABEL[level]}</span>
          {source ? <span className="ui-level__src"> · {SOURCE_LABEL[source]}</span> : null}
        </span>
      ) : (
        <span className="ui-level__src">Not enough data yet</span>
      )}
    </span>
  );
}
