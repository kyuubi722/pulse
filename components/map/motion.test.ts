import { describe, expect, it } from "vitest";
import { levelShift } from "./motion";

describe("levelShift", () => {
  it("does not animate a venue seen for the first time", () => {
    expect(levelShift(undefined, "packed")).toBeNull();
  });
  it("does not animate an unchanged level", () => {
    expect(levelShift("busy", "busy")).toBeNull();
    expect(levelShift(null, null)).toBeNull();
  });
  it("rises when the level goes up, including from no data", () => {
    expect(levelShift("quiet", "warming")).toBe("rise");
    expect(levelShift(null, "quiet")).toBe("rise");
    expect(levelShift("warming", "packed")).toBe("rise");
  });
  it("falls when the level goes down, including to no data", () => {
    expect(levelShift("packed", "busy")).toBe("fall");
    expect(levelShift("quiet", null)).toBe("fall");
  });
});
