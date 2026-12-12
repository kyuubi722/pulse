import { describe, expect, it } from "vitest";
import { normalizeName } from "@/lib/names";
import top from "./spotify_top_artists.json";
import artists from "./artists.json";
import events from "./events.json";
import sets from "./sets.json";

describe("spotify demo fixture", () => {
  const tonight = new Set(events.filter((e) => e.startsAt.startsWith("2026-12-12")).map((e) => e.id));
  const playing = new Set(sets.filter((s) => tonight.has(s.eventId)).map((s) => s.artistId));
  const matched = top.items.map((i) => artists.find((a) => normalizeName(a.name) === normalizeName(i.name)));
  it("has 6 to 10 artists, each matching a ro_urban seed artist by name", () => {
    expect(top.items.length).toBeGreaterThanOrEqual(6);
    expect(top.items.length).toBeLessThanOrEqual(10);
    for (const [i, a] of matched.entries()) {
      expect(a, top.items[i].name).toBeDefined();
      expect(a!.tags).toContain("ro_urban");
    }
  });
  it("plays tonight, and ids follow spotify-<normalized name>", () => {
    for (const a of matched) expect(playing.has(a!.id), a!.name).toBe(true);
    for (const i of top.items) expect(i.id).toBe(`spotify-${normalizeName(i.name)}`);
  });
});
