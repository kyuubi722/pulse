// OWNER: dev2. Toggle "I'm going" for an event; returns the new state and count. Also logs a ticket-link click.
import type { GoingResult } from "@/lib/types";

export async function setGoing(_userId: string, _eventId: string, going: boolean): Promise<GoingResult> {
  return { ok: true, going, goingCount: going ? 121 : 120 };
}

export async function logTicketClick(_userId: string | null, _eventId: string): Promise<void> {}
