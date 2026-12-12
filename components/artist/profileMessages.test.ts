import { describe, expect, it } from "vitest";
import { outcomeMessage, shouldFallBack, spotifyOutcome } from "./profileMessages";

describe("profile Spotify outcome", () => {
  it("only known reasons parse", () => {
    expect(spotifyOutcome("imported")).toBe("imported");
    expect(spotifyOutcome("bad_state")).toBe("bad_state");
    for (const p of [undefined, null, "", "x", "IMPORTED"]) expect(spotifyOutcome(p)).toBeNull();
  });
  it("DEMO_MODE falls back to the demo import on any error, never on success or no param", () => {
    for (const o of ["error", "not_configured", "denied", "bad_state", "no_code"] as const) {
      expect(shouldFallBack(o, true)).toBe(true);
      expect(shouldFallBack(o, false)).toBe(false);
    }
    expect(shouldFallBack("imported", true)).toBe(false);
    expect(shouldFallBack(null, true)).toBe(false);
  });
  it("messages", () => {
    expect(outcomeMessage("denied", false)).toMatch(/cancelled/);
    expect(outcomeMessage("error", true)).toMatch(/demo taste profile/);
    expect(outcomeMessage("imported", true)).toMatch(/Imported/);
  });
});
