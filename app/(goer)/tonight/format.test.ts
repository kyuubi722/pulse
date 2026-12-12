import { describe, expect, it } from "vitest";
import { dayLabel, entryLine, shortTitle, startLabel, startsIn, weekday, whenLabel } from "./format";

describe("goer formatters", () => {
  it("drops a trailing ' @ venue' from the title only", () => {
    expect(shortTitle("Trap Night @ Club Ritmo", "Club Ritmo")).toBe("Trap Night");
    expect(shortTitle("Trap Night", "Club Ritmo")).toBe("Trap Night");
    expect(shortTitle("Trap Night @ Lac Verde", "Club Ritmo")).toBe("Trap Night @ Lac Verde");
    expect(shortTitle(" @ Club Ritmo", "Club Ritmo")).toBe(" @ Club Ritmo");
  });

  it("writes entry and age", () => {
    expect(entryLine("ticketed", 18)).toBe("Ticketed · 18+");
    expect(entryLine("free")).toBe("Free");
  });

  it("says Starts before the event and From after", () => {
    const at = "2026-12-12T21:00:00Z";
    expect(startLabel(at, Date.parse(at) - 60_000)).toBe("Starts 23:00");
    expect(startLabel(at, Date.parse(at))).toBe("From 23:00");
  });

  it("formats day and countdown in Bucharest time", () => {
    expect(dayLabel("2026-12-12T22:30:00Z")).toBe("Sun 13 Dec");
    expect(weekday("2026-12-12T22:30:00Z")).toBe("Sun");
    expect(whenLabel("2026-12-12T19:00:00Z", Date.parse("2026-12-12T21:00:00Z"))).toBe("Tonight");
    expect(whenLabel("2026-12-13T19:00:00Z", Date.parse("2026-12-12T21:00:00Z"))).toBe("Sun 13 Dec");
    expect(startsIn("2026-12-12T21:00:00Z", Date.parse("2026-12-12T19:30:00Z"))).toBe("in 1h 30m");
    expect(startsIn("2026-12-12T21:00:00Z", Date.parse("2026-12-12T21:10:00Z"))).toBe("starting now");
  });
});
