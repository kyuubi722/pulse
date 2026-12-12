import { describe, expect, it } from "vitest";
import { buildTaste, cleanDisplayName } from "./profile";

const art = (id: string, name: string) => ({ id, name, spotify_id: null, tags: ["ro_urban"], photo_url: null, pending: false });

describe("buildTaste", () => {
  it("orders by rank, flags followed artists, drops rows whose artist is gone", () => {
    const out = buildTaste([{ artist_id: "a2", rank: 2, artists: art("a2", "B") }, { artist_id: "a1", rank: 1, artists: art("a1", "A") }, { artist_id: "gone", rank: 3, artists: null }], ["a2", "zz"]);
    expect(out.map((t) => [t.artist.id, t.rank, t.following])).toEqual([["a1", 1, false], ["a2", 2, true]]);
    expect(out[0].artist).toEqual({ id: "a1", name: "A", spotifyId: undefined, tags: ["ro_urban"], photoUrl: undefined, pending: undefined });
  });
  it("nothing is followed unless a follows row exists", () => {
    expect(buildTaste([{ artist_id: "a1", rank: 1, artists: art("a1", "A") }], []).every((t) => !t.following)).toBe(true);
  });
});

describe("cleanDisplayName", () => {
  it("trims, collapses whitespace, strips control chars, caps at 40", () => {
    expect(cleanDisplayName("  Ana \n  Maria\u0007 ")).toBe("Ana Maria");
    expect(cleanDisplayName("x".repeat(60))).toHaveLength(40);
    expect(cleanDisplayName(undefined)).toBe("");
  });
});
