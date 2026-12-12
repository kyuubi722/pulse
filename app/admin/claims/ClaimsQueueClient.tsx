"use client";

// OWNER: dev5.
import { useState } from "react";
import { Badge, Button, Card } from "@/components/ui";
import type { ClaimRequest } from "@/lib/types";

export function ClaimsQueueClient({ initialClaims }: { initialClaims: ClaimRequest[] }) {
  const [claims, setClaims] = useState<ClaimRequest[]>(initialClaims);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function decide(id: string, decision: "approved" | "rejected") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reviewNote: notes[id] ?? "" }),
      });
      const data = (await res.json()) as { ok: boolean };
      if (res.ok && data.ok) {
        setClaims((prev) => prev.filter((c) => c.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  if (claims.length === 0) {
    return (
      <Card>
        <p style={{ margin: 0, color: "var(--muted)" }}>No pending claims in the queue.</p>
      </Card>
    );
  }

  return (
    <div style={{ display: "grid", gap: "var(--space-3)" }}>
      {claims.map((claim) => (
        <Card key={claim.id} style={{ display: "grid", gap: "var(--space-3)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--space-2)" }}>
            <strong>
              {claim.newVenue ? `New venue: ${claim.newVenue.name}` : `Venue: ${claim.venueId}`}
            </strong>
            <Badge>{claim.status}</Badge>
          </div>

          {claim.newVenue ? (
            <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--fg-secondary)" }}>
              Address: {claim.newVenue.address}
              {claim.newVenue.lat !== undefined && claim.newVenue.lng !== undefined
                ? ` (${claim.newVenue.lat}, ${claim.newVenue.lng})`
                : ""}
            </p>
          ) : null}

          <div style={{ fontSize: "var(--text-sm)", color: "var(--fg-secondary)", display: "grid", gap: 4 }}>
            <span>
              Contact: {claim.contactName} ({claim.contactRole})
            </span>
            <span>
              Email: {claim.contactEmail}
              {claim.contactPhone ? ` • Phone: ${claim.contactPhone}` : ""}
            </span>
            <span>
              Evidence:{" "}
              <a href={claim.evidenceUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>
                {claim.evidenceUrl}
              </a>
            </span>
            {claim.note ? <span>Note: {claim.note}</span> : null}
          </div>

          <input
            placeholder="Review note (optional)"
            value={notes[claim.id] ?? ""}
            onChange={(e) => setNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))}
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-strong)",
              background: "var(--bg-elevated)",
            }}
          />

          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <Button
              variant="primary"
              size="sm"
              disabled={busyId === claim.id}
              onClick={() => void decide(claim.id, "approved")}
            >
              Approve
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={busyId === claim.id}
              onClick={() => void decide(claim.id, "rejected")}
            >
              Reject
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}
