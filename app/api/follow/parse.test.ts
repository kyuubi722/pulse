import { describe, expect, it } from "vitest";
import { parseFollowBody } from "./parse";

describe("parseFollowBody", () => {
  it("accepts one artistId or a list, and follow defaults to false", () => {
    expect(parseFollowBody({ artistId: "a1", follow: true })).toEqual({ artistIds: ["a1"], follow: true });
    expect(parseFollowBody({ artistIds: ["a1", "a2", "a1"], follow: true })).toEqual({ artistIds: ["a1", "a2"], follow: true });
    expect(parseFollowBody({ artistId: "a1" })).toEqual({ artistIds: ["a1"], follow: false });
    expect(parseFollowBody({ artistId: "a1", follow: "yes" })).toEqual({ artistIds: ["a1"], follow: false });
  });
  it("rejects missing, empty or non-string ids and non-object bodies", () => {
    for (const raw of [null, undefined, "x", [], {}, { artistIds: [] }, { artistId: "" }, { artistId: 5 }, { artistIds: ["a1", 2] }, { artistIds: "a1" }]) {
      expect(parseFollowBody(raw)).toBeNull();
    }
  });
});
