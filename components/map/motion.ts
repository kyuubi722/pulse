import type { Level } from "@/lib/types";

const RANK: Record<Level, number> = { quiet: 1, warming: 2, busy: 3, packed: 4 };

// Which way a venue's level moved since the last map update; null when it did not move or the venue is new to the map.
export function levelShift(prev: Level | null | undefined, next: Level | null): "rise" | "fall" | null {
  if (prev === undefined || prev === next) return null;
  const a = prev ? RANK[prev] : 0;
  const b = next ? RANK[next] : 0;
  return b > a ? "rise" : "fall";
}
