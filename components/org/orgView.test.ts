import { describe, expect, it } from "vitest";
import { eventDayLabel, eventStatusTag, formatCount, needsVenueSays, setProgress } from "./orgView";

describe("setProgress", () => {
  const start = "2026-12-12T23:00:00+02:00";
  const end = "2026-12-13T00:30:00+02:00";

  it("gives the played share of the set", () => {
    expect(setProgress(start, end, Date.parse("2026-12-12T23:45:00+02:00"))).toBeCloseTo(0.5);
  });

  it("clamps before the start and after the end", () => {
    expect(setProgress(start, end, Date.parse("2026-12-12T22:00:00+02:00"))).toBe(0);
    expect(setProgress(start, end, Date.parse("2026-12-13T02:00:00+02:00"))).toBe(1);
  });

  it("returns null when the times cannot give a progress", () => {
    expect(setProgress(end, start, Date.parse(start))).toBeNull();
    expect(setProgress(start, start, Date.parse(start))).toBeNull();
    expect(setProgress("nope", end, Date.parse(start))).toBeNull();
  });
});

describe("eventStatusTag", () => {
  it("maps each event status to its tag", () => {
    expect(eventStatusTag("open")).toEqual({ label: "Open", tone: "accent" });
    expect(eventStatusTag("draft")).toEqual({ label: "Draft", tone: "default" });
    expect(eventStatusTag("ended")).toEqual({ label: "Ended", tone: "default" });
  });
});

describe("needsVenueSays", () => {
  it("asks only for an open event without a Venue says level", () => {
    expect(needsVenueSays({ status: "open" }, "going")).toBe(true);
    expect(needsVenueSays({ status: "open" }, null)).toBe(true);
    expect(needsVenueSays({ status: "open" }, "guests")).toBe(true);
    expect(needsVenueSays({ status: "open" }, "venue")).toBe(false);
    expect(needsVenueSays({ status: "open" }, "both")).toBe(false);
    expect(needsVenueSays({ status: "draft" }, null)).toBe(false);
    expect(needsVenueSays({ status: "ended" }, null)).toBe(false);
    expect(needsVenueSays(null, null)).toBe(false);
  });
});

describe("eventDayLabel", () => {
  const ev = { startsAt: "2026-12-12T22:00:00+02:00", endsAt: "2026-12-13T05:00:00+02:00" };

  it("says tonight on the start day and while the event runs", () => {
    expect(eventDayLabel(ev, Date.parse("2026-12-12T15:00:00+02:00"))).toBe("tonight");
    expect(eventDayLabel(ev, Date.parse("2026-12-13T02:00:00+02:00"))).toBe("tonight");
  });

  it("gives the date otherwise", () => {
    expect(eventDayLabel(ev, Date.parse("2026-12-05T20:00:00+02:00"))).toBe("Sat 12 Dec");
    expect(eventDayLabel(ev, Date.parse("2026-12-13T12:00:00+02:00"))).toBe("Sat 12 Dec");
  });
});

describe("formatCount", () => {
  it("groups thousands", () => {
    expect(formatCount(1240)).toBe("1,240");
    expect(formatCount(60)).toBe("60");
  });
});
