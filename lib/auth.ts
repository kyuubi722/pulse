import { DEMO_MODE } from "@/lib/config";
import type { Role } from "@/lib/types";

// STUB, owned by dev5. Everyone may call these; only dev4 edits this file.
export async function getUserId(): Promise<string> {
  return "demo-user";
}

// Pulse team reviewers (claims). DEMO_MODE lets anyone review so the demo can show the loop.
export async function isAdmin(_userId: string): Promise<boolean> {
  return DEMO_MODE;
}

export async function hasRole(_userId: string, _venueId: string, _roles: Role[]): Promise<boolean> {
  return DEMO_MODE; // dev4 replaces with a venue_members lookup
}
