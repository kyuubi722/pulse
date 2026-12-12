import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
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
    const dir = mkdtempSync(path.join(tmpdir(), "pulse-demo-test-"));
    const envPath = path.join(dir, ".env.local");
    writeFileSync(envPath, "DEMO_MODE=true\nDEMO_CLOCK=\n", "utf8");

    try {
      const { DEFAULT_DEMO_CLOCK, setDemoClock, replayHeroEvent, resetDemo } = await import("@/server/demo");

      const clockRes = await setDemoClock("2026-12-12T23:30:00+02:00", envPath);
      expect(clockRes.ok).toBe(true);
      expect(clockRes.now).toBe(new Date("2026-12-12T23:30:00+02:00").toISOString());
      expect(readFileSync(envPath, "utf8")).toContain("DEMO_CLOCK=2026-12-12T23:30:00+02:00");

      const clearRes = await setDemoClock(null, envPath);
      expect(clearRes.ok).toBe(true);
      expect(readFileSync(envPath, "utf8")).toMatch(/^DEMO_CLOCK=$/m);

      const replayRes = await replayHeroEvent();
      expect(replayRes.ok).toBe(false);
      expect(replayRes.error).toBe("supabase_not_configured");

      const resetRes = await resetDemo(envPath);
      expect(resetRes.ok).toBe(true);
      expect(resetRes.now).toBe(new Date(DEFAULT_DEMO_CLOCK).toISOString());
      expect(readFileSync(envPath, "utf8")).toContain(`DEMO_CLOCK=${DEFAULT_DEMO_CLOCK}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
