// OWNER: dev5. Replay, clock control, reset.
import { setNow } from "@/lib/time";

export async function setDemoClock(iso: string | null): Promise<void> {
  setNow(iso);
}
