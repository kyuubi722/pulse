// OWNER: dev4. Event builder, Open tonight, Now on stage. Write checks go through lib/auth hasRole.
import type { EventRow, SetRow } from "@/lib/types";

export async function upsertEvent(_userId: string, event: EventRow, _sets: SetRow[]): Promise<EventRow> {
  return event;
}
export async function setNowOnStage(_userId: string, _setId: string): Promise<void> {}
