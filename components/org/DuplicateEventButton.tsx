"use client";
// OWNER: dev4. One-tap "Duplicate for next week" action on the dashboard event list.

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EventRow } from "@/lib/types";

export function DuplicateEventButton({ venueId, eventId }: { venueId: string; eventId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const duplicate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/events/duplicate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Failed (${res.status})`);
      }
      const draft = (await res.json()) as EventRow;
      router.push(`/org/${venueId}/events?eventId=${encodeURIComponent(draft.id)}`);
    } catch (err) {
      setError((err as Error).message || "Could not duplicate.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="pulse-btn pulse-btn--ghost pulse-btn--sm" disabled={busy} onClick={duplicate}>
        {busy ? "Copying..." : "Duplicate +7d"}
      </button>
      {error && (
        <span className="org-error-inline" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
