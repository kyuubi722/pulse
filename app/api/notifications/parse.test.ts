import { describe, expect, it } from "vitest";
import { parseReadBody } from "./parse";

describe("parseReadBody", () => {
  it("no body or no ids means all unread", () => {
    expect(parseReadBody(undefined)).toBeUndefined();
    expect(parseReadBody(null)).toBeUndefined();
    expect(parseReadBody({})).toBeUndefined();
    expect(parseReadBody({ all: true })).toBeUndefined();
  });
  it("accepts string or integer ids, deduped", () => {
    expect(parseReadBody({ ids: ["1", 2, "1"] })).toEqual(["1", "2"]);
  });
  it("rejects bad shapes", () => {
    for (const raw of ["x", [], { ids: [] }, { ids: "1" }, { ids: ["a"] }, { ids: [1.5] }, { ids: [null] }, { ids: ["1; drop"] }]) {
      expect(parseReadBody(raw)).toBeNull();
    }
  });
});
