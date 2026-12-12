import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("server/claims", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("DEMO_MODE", "false");
    vi.stubEnv("PULSE_ADMIN_IDS", "reviewer-1");
  });

  afterEach(async () => {
    const { resetMemoryClaimsForTest } = await import("@/server/claims");
    resetMemoryClaimsForTest();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("stores a pending claim, blocks non-admin review, and approves newVenue claims for admins", async () => {
    const { requestClaim, myClaim, listClaims, decideClaim } = await import("@/server/claims");

    const reqRes = await requestClaim("user-1", null, {
      newVenue: { name: "Club Test", address: "Str. Lipscani 10" },
      contactName: "Ion",
      contactRole: "Owner",
      contactEmail: "ion@clubtest.ro",
      evidenceUrl: "https://clubtest.ro/about",
    });
    expect(reqRes.ok).toBe(true);

    const mine = await myClaim("user-1", "");
    expect(mine?.status).toBe("pending");
    expect(mine?.newVenue?.name).toBe("Club Test");

    expect(await listClaims("user-1")).toEqual([]);
    expect((await listClaims("reviewer-1")).length).toBe(1);

    expect((await decideClaim("user-1", reqRes.claimId, "approved", "nope")).ok).toBe(false);
    expect((await decideClaim("reviewer-1", reqRes.claimId, "approved", "Verified")).ok).toBe(true);

    const updated = await myClaim("user-1", "");
    expect(updated?.status).toBe("approved");
    expect(updated?.venueId).toBe(`v-${reqRes.claimId}`);
  });

  it("rejects invalid claims and keeps rejected claims without venueId", async () => {
    const { requestClaim, decideClaim, myClaim } = await import("@/server/claims");

    const bad = await requestClaim("user-2", null, {
      contactName: "",
      contactRole: "Owner",
      contactEmail: "a@b.ro",
      evidenceUrl: "https://b.ro",
    });
    expect(bad.ok).toBe(false);

    const okRes = await requestClaim("user-2", "v1", {
      contactName: "Mara",
      contactRole: "Promoter",
      contactEmail: "mara@v1.ro",
      evidenceUrl: "https://v1.ro",
    });
    expect(okRes.ok).toBe(true);

    expect((await decideClaim("reviewer-1", okRes.claimId, "rejected", "Not listed on page")).ok).toBe(true);
    const mine = await myClaim("user-2", "v1");
    expect(mine?.status).toBe("rejected");
    expect(mine?.reviewNote).toBe("Not listed on page");
  });
});

describe("manager invites", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("DEMO_MODE", "true");
  });

  afterEach(async () => {
    const { resetMemoryClaimsForTest, resetMemoryInvitesForTest } = await import("@/server/claims");
    resetMemoryClaimsForTest();
    resetMemoryInvitesForTest();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("creates and accepts a manager invite and exposes membership", async () => {
    const { createManagerInvite, acceptManagerInvite, getUserMemberships } = await import("@/server/claims");

    const inv = await createManagerInvite("owner-1", "v1");
    expect(inv.ok).toBe(true);
    expect(inv.token).toBeTruthy();

    const acc = await acceptManagerInvite("mgr-1", inv.token!);
    expect(acc.ok).toBe(true);
    expect(acc.venueId).toBe("v1");

    const memberships = await getUserMemberships("mgr-1");
    expect(memberships.some((m) => m.venueId === "v1" && m.role === "manager")).toBe(true);
    expect(memberships.some((m) => m.venueId === "v2")).toBe(false);
  });
});
