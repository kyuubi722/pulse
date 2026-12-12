import { cookies } from "next/headers";
import { DEMO_MODE } from "@/lib/config";
import { serverDb } from "@/lib/supabase";
import type { Role } from "@/lib/types";

export const USER_COOKIE_NAME = "pulse_uid";
export const DEMO_IMPERSONATE_COOKIE = "pulse_demo_uid";

export async function getUserId(): Promise<string> {
  try {
    const store = await cookies();
    if (DEMO_MODE) {
      const impersonated = store.get(DEMO_IMPERSONATE_COOKIE)?.value;
      if (impersonated) return impersonated;
    }
    const existing = store.get(USER_COOKIE_NAME)?.value;
    if (existing) return existing;

    const created = DEMO_MODE ? "demo-user" : `anon-${crypto.randomUUID()}`;
    try {
      store.set(USER_COOKIE_NAME, created, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 365,
      });
    } catch {
      // Server Components cannot mutate cookies; Route Handlers will persist it.
    }
    return created;
  } catch {
    return DEMO_MODE ? "demo-user" : `anon-${crypto.randomUUID()}`;
  }
}

// Pulse team reviewers (claims). DEMO_MODE lets anyone review so the demo can show the loop.
export async function isAdmin(userId: string): Promise<boolean> {
  if (DEMO_MODE) return true;
  if (!userId) return false;
  const allowlist = (process.env.PULSE_ADMIN_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowlist.includes(userId);
}

export async function hasRole(userId: string, venueId: string, roles: Role[]): Promise<boolean> {
  if (DEMO_MODE) return true;
  if (!userId || !venueId || roles.length === 0) return false;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;

  const { data, error } = await serverDb()
    .from("venue_members")
    .select("role")
    .eq("venue_id", venueId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return false;
  return roles.includes(data.role as Role);
}
