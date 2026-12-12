import { describe, expect, it } from "vitest";
import { isActive, navItems } from "./nav";

describe("navItems", () => {
  it("shows the fan tabs outside the organizer screens", () => {
    expect(navItems("/map").map((i) => i.label)).toEqual(["Map", "Tonight", "Inbox", "Profile"]);
    expect(navItems("/claim").map((i) => i.label)).toEqual(["Map", "Tonight", "Inbox", "Profile"]);
  });
  it("shows Dashboard, Events and Live for the venue being viewed", () => {
    expect(navItems("/org/v1/live").map((i) => i.href)).toEqual(["/org/v1", "/org/v1/events", "/org/v1/live"]);
  });
});

describe("isActive", () => {
  it("marks Dashboard only on the dashboard itself", () => {
    const [dash, events, live] = navItems("/org/v1/events");
    expect(isActive(dash, "/org/v1/events")).toBe(false);
    expect(isActive(events, "/org/v1/events")).toBe(true);
    expect(isActive(live, "/org/v1/events")).toBe(false);
    expect(isActive(dash, "/org/v1")).toBe(true);
  });
  it("keeps a fan tab active on its sub-pages", () => {
    expect(isActive(navItems("/map")[0], "/map")).toBe(true);
    expect(isActive(navItems("/tonight")[1], "/tonight/x")).toBe(true);
  });
});
