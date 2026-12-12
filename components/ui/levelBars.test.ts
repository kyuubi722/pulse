import { describe, expect, it } from "vitest";
import { barStates } from "./levelBars";

describe("barStates", () => {
  it("lights one bar per level step", () => {
    expect(barStates("quiet")).toEqual(["on", "off", "off", "off"]);
    expect(barStates("warming")).toEqual(["on", "on", "off", "off"]);
    expect(barStates("busy")).toEqual(["on", "on", "on", "off"]);
    expect(barStates("packed")).toEqual(["on", "on", "on", "on"]);
  });
  it("draws dashed bars when there is no data", () => {
    expect(barStates(null)).toEqual(["dash", "dash", "dash", "dash"]);
  });
  it("marks disagreement with the first and last bar, whatever the level", () => {
    expect(barStates("packed", true)).toEqual(["info", "off", "off", "info"]);
    expect(barStates(null, true)).toEqual(["info", "off", "off", "info"]);
  });
});
