// Pin label collision. Pins are anchored at their bottom centre; a pin shows its name and level only if that
// full pill does not cover a pin or label already placed. Higher rank (selected, then hotter) is placed first.
export interface PinBox {
  id: string;
  x: number;
  y: number;
  full: number;
  compact: number;
  rank: number;
}

export const PIN_HEIGHT = 38; // visible pill and pointer; the 44 px tap target has 6 px of transparent padding on top

type Rect = { x: number; y: number; w: number; h: number };
const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function labelledPins(pins: PinBox[], h = PIN_HEIGHT): Set<string> {
  const shown = new Set<string>();
  const taken: Rect[] = [];
  for (const p of [...pins].sort((a, b) => b.rank - a.rank)) {
    const full = { x: p.x - p.full / 2, y: p.y - h, w: p.full, h };
    if (taken.some((t) => hit(full, t))) taken.push({ x: p.x - p.compact / 2, y: p.y - h, w: p.compact, h });
    else {
      shown.add(p.id);
      taken.push(full);
    }
  }
  return shown;
}
