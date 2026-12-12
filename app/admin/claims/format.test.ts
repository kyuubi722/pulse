import { describe, expect, it } from "vitest";
import { shortUrl, timeAgo } from "./format";

const NOW = "2026-12-12T22:00:00Z";

describe("timeAgo", () => {
  it("says just now under a minute, and for a clock set before the claim", () => {
    expect(timeAgo("2026-12-12T21:59:30Z", NOW)).toBe("just now");
    expect(timeAgo("2026-12-12T23:00:00Z", NOW)).toBe("just now");
  });

  it("counts minutes, hours and days", () => {
    expect(timeAgo("2026-12-12T21:35:00Z", NOW)).toBe("25 min ago");
    expect(timeAgo("2026-12-12T19:30:00Z", NOW)).toBe("2 h ago");
    expect(timeAgo("2026-12-09T22:00:00Z", NOW)).toBe("3 d ago");
  });

  it("returns an empty string for a bad date", () => {
    expect(timeAgo("nope", NOW)).toBe("");
  });
});

describe("shortUrl", () => {
  it("drops the scheme and trailing slash", () => {
    expect(shortUrl("https://neonalley.ro/about/")).toBe("neonalley.ro/about");
    expect(shortUrl("http://turbina.ro")).toBe("turbina.ro");
    expect(shortUrl("turbina.ro/contact")).toBe("turbina.ro/contact");
  });
});
