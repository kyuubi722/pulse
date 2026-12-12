// OWNER: dev5.
import type { HTMLAttributes } from "react";
import type { Level, Source } from "@/lib/types";

const LEVEL_LABELS: Record<Level, string> = {
  quiet: "Quiet",
  warming: "Warming",
  busy: "Busy",
  packed: "Packed",
};

const SOURCE_LABELS: Record<Source, string> = {
  venue: "Venue says",
  guests: "Guests say",
  both: "Venue says + Guests say",
  going: "People going",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Level | "unknown" | "low-confidence" | "default";
}

export function Badge({ tone = "default", className = "", children, ...rest }: BadgeProps) {
  const toneClass = tone === "default" ? "" : ` pulse-badge--${tone}`;
  return (
    <span className={`pulse-badge${toneClass}${className ? ` ${className}` : ""}`} {...rest}>
      {children}
    </span>
  );
}

export function LevelBadge({ level, className = "" }: { level: Level | null; className?: string }) {
  if (!level) {
    return (
      <Badge tone="unknown" className={className}>
        Not enough data yet
      </Badge>
    );
  }
  return (
    <Badge tone={level} className={className}>
      <span className="pulse-badge-dot" aria-hidden="true" />
      <span>{LEVEL_LABELS[level]}</span>
    </Badge>
  );
}

export function SourceBadge({ source, className = "" }: { source: Source | null; className?: string }) {
  if (!source) return null;
  return <Badge className={className}>{SOURCE_LABELS[source]}</Badge>;
}

export function LowConfidenceBadge({ show = true, className = "" }: { show?: boolean; className?: string }) {
  if (!show) return null;
  return (
    <Badge tone="low-confidence" className={className} title="Venue status and guest reports disagree">
      Mixed signals
    </Badge>
  );
}
