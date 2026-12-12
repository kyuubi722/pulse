import { afterEach, describe, expect, it, vi } from "vitest";
import { setNow } from "@/lib/time";

describe("server/demo", () => {
  afterEach(() => {
    setNow(null);
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("blocks demo actions when DEMO_MODE is off", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    const { setDemoClock, replayHeroEvent, resetDemo } = await import("@/server/demo");

    expect((await setDemoClock("2026-12-12T23:30:00+02:00")).ok).toBe(false);
    expect((await replayHeroEvent()).ok).toBe(false);
    expect((await resetDemo()).ok).toBe(false);
  });

  it("updates now() when DEMO_MODE is on and reports missing service key cleanly", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const { setDemoClock, replayHeroEvent, resetDemo } = await import("@/server/demo");

    const clockRes = await setDemoClock("2026-12-12T23:30:00+02:00");
    expect(clockRes.ok).toBe(true);
    expect(clockRes.now).toBe(new Date("2026-12-12T23:30:00+02:00").toISOString());

    const replayRes = await replayHeroEvent();
    expect(replayRes.ok).toBe(false);
    expect(replayRes.error).toBe("supabase_not_configured");

    const resetRes = await resetDemo();
    expect(resetRes.ok).toBe(true);
  });
});
