import { afterEach, describe, expect, it, vi } from "vitest";

const cookieMap = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieMap.has(name) ? { name, value: cookieMap.get(name)! } : undefined),
    set: (name: string, value: string) => {
      cookieMap.set(name, value);
    },
  }),
}));

describe("lib/auth", () => {
  afterEach(() => {
    cookieMap.clear();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns true for hasRole and isAdmin in DEMO_MODE", async () => {
    vi.stubEnv("DEMO_MODE", "true");
    const { hasRole, isAdmin, getUserId } = await import("@/lib/auth");

    expect(await getUserId()).toBe("demo-user");
    expect(await isAdmin("anyone")).toBe(true);
    expect(await hasRole("anyone", "v1", ["owner"])).toBe(true);
  });

  it("creates and reuses an anonymous cookie id and denies roles when DEMO_MODE is false", async () => {
    vi.stubEnv("DEMO_MODE", "false");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("PULSE_ADMIN_IDS", "admin-1");
    const { hasRole, isAdmin, getUserId } = await import("@/lib/auth");

    const uid1 = await getUserId();
    const uid2 = await getUserId();
    expect(uid1).toMatch(/^anon-/);
    expect(uid2).toBe(uid1);

    expect(await isAdmin(uid1)).toBe(false);
    expect(await isAdmin("admin-1")).toBe(true);
    expect(await hasRole(uid1, "v1", ["owner", "manager"])).toBe(false);
  });
});
