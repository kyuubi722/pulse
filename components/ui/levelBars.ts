import type { Level } from "@/lib/types";

export type Bar = "on" | "off" | "dash" | "info";

const COUNT: Record<Level, number> = { quiet: 1, warming: 2, busy: 3, packed: 4 };

// The four signal bars of assets/design (v2): one bar per step of the level, dashed outlines with no data,
// and the first and last bar in the info colour when the venue and guests disagree.
export function barStates(level: Level | null, lowConfidence = false): Bar[] {
  if (lowConfidence) return ["info", "off", "off", "info"];
  if (!level) return ["dash", "dash", "dash", "dash"];
  return [0, 1, 2, 3].map((i) => (i < COUNT[level] ? "on" : "off"));
}
