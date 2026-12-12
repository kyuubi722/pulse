import { describe, expect, it } from "vitest";
import { canGo } from "./going";

describe("canGo", () => {
  const t = Date.parse("2026-12-12T20:00:00Z");
  it("allows an open event that has not ended", () => expect(canGo({ status: "open", ends_at: "2026-12-13T01:00:00Z" }, t)).toBe(true));
  it("rejects ended, draft and past events", () => {
    expect(canGo({ status: "ended", ends_at: "2026-12-13T01:00:00Z" }, t)).toBe(false);
    expect(canGo({ status: "draft", ends_at: "2026-12-13T01:00:00Z" }, t)).toBe(false);
    expect(canGo({ status: "open", ends_at: "2026-12-12T19:00:00Z" }, t)).toBe(false);
  });
});
