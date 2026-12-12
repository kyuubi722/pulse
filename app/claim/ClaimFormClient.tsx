"use client";

// OWNER: dev5.
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card } from "@/components/ui";
import type { ClaimRequest, Venue } from "@/lib/types";

const INPUT_STYLE = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--border-strong)",
  background: "var(--bg-elevated)",
};

export function ClaimFormClient({
  venues,
  initialVenueId,
  initialClaim,
}: {
  venues: Venue[];
  initialVenueId: string;
  initialClaim: ClaimRequest | null;
}) {
  const [claim, setClaim] = useState<ClaimRequest | null>(initialClaim);
  const [venueId, setVenueId] = useState(initialVenueId || venues[0]?.id || "");
  const [notListed, setNotListed] = useState(false);
  const [newVenueName, setNewVenueName] = useState("");
  const [newVenueAddress, setNewVenueAddress] = useState("");
  const [newVenueLat, setNewVenueLat] = useState("");
  const [newVenueLng, setNewVenueLng] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");

  if (claim?.status === "pending") {
    return (
      <Card style={{ display: "grid", gap: "var(--space-3)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-2)" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-lg)" }}>Claim submitted</h2>
          <Badge>Pending</Badge>
        </div>
        <p style={{ margin: 0 }}>Under review, usually 1 to 2 business days.</p>
        <p style={{ margin: 0, color: "var(--muted)", fontSize: "var(--text-sm)" }}>
          Target: {claim.newVenue ? `${claim.newVenue.name} (${claim.newVenue.address})` : claim.venueId}
        </p>
      </Card>
    );
  }

  if (claim?.status === "approved") {
    return (
      <Card style={{ display: "grid", gap: "var(--space-3)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-2)" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-lg)" }}>Venue claim approved</h2>
          <Badge tone="quiet">Approved</Badge>
        </div>
        {claim.reviewNote ? <p style={{ margin: 0, color: "var(--fg-secondary)" }}>{claim.reviewNote}</p> : null}
        {claim.venueId ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
            <Link href={`/org/${claim.venueId}`} className="pulse-btn pulse-btn--primary pulse-btn--md">
              Open organizer area
            </Link>
            <Button
              variant="secondary"
              onClick={async () => {
                const res = await fetch("/api/claims/invite", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "create", venueId: claim.venueId }),
                });
                const data = (await res.json()) as { ok: boolean; inviteUrl?: string };
                if (data.ok && data.inviteUrl) setInviteUrl(data.inviteUrl);
              }}
            >
              Invite manager
            </Button>
          </div>
        ) : null}
        {inviteUrl ? (
          <p style={{ margin: 0, fontSize: "var(--text-sm)" }}>
            Invite link: <code>{inviteUrl}</code>
          </p>
        ) : null}
      </Card>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const latNum = newVenueLat.trim() ? Number(newVenueLat) : undefined;
      const lngNum = newVenueLng.trim() ? Number(newVenueLng) : undefined;
      const payload = {
        venueId: notListed ? null : venueId || null,
        newVenue: notListed
          ? {
              name: newVenueName,
              address: newVenueAddress,
              lat: Number.isFinite(latNum) ? latNum : undefined,
              lng: Number.isFinite(lngNum) ? lngNum : undefined,
            }
          : undefined,
        contactName,
        contactRole,
        contactEmail,
        contactPhone: contactPhone || undefined,
        evidenceUrl,
        note: note || undefined,
      };
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok: boolean; claimId: string };
      if (!res.ok || !data.ok) {
        setError("Please fill all required fields.");
        return;
      }
      setClaim({
        id: data.claimId,
        venueId: payload.venueId ?? undefined,
        newVenue: payload.newVenue,
        userId: "",
        contactName,
        contactRole,
        contactEmail,
        contactPhone: contactPhone || undefined,
        evidenceUrl,
        note: note || undefined,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
    } catch {
      setError("Failed to submit claim.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      {claim?.status === "rejected" ? (
        <div style={{ marginBottom: "var(--space-4)", padding: "var(--space-3)", borderRadius: "var(--radius-sm)", border: "1px solid var(--danger)" }}>
          <strong>Previous claim rejected</strong>
          {claim.reviewNote ? <p style={{ margin: "4px 0 0", fontSize: "var(--text-sm)" }}>{claim.reviewNote}</p> : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-3)" }}>
        <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontSize: "var(--text-sm)" }}>
          <input
            type="checkbox"
            checked={notListed}
            onChange={(e) => setNotListed(e.target.checked)}
          />
          <span>Venue not listed? Add it</span>
        </label>

        {notListed ? (
          <div style={{ display: "grid", gap: "var(--space-2)" }}>
            <input
              required
              placeholder="Venue name *"
              value={newVenueName}
              onChange={(e) => setNewVenueName(e.target.value)}
              style={INPUT_STYLE}
            />
            <input
              required
              placeholder="Venue address *"
              value={newVenueAddress}
              onChange={(e) => setNewVenueAddress(e.target.value)}
              style={INPUT_STYLE}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)" }}>
              <input
                placeholder="Map pin lat (optional)"
                value={newVenueLat}
                onChange={(e) => setNewVenueLat(e.target.value)}
                style={INPUT_STYLE}
              />
              <input
                placeholder="Map pin lng (optional)"
                value={newVenueLng}
                onChange={(e) => setNewVenueLng(e.target.value)}
                style={INPUT_STYLE}
              />
            </div>
          </div>
        ) : (
          <select value={venueId} onChange={(e) => setVenueId(e.target.value)} style={INPUT_STYLE}>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        )}

        <input required placeholder="Contact name *" value={contactName} onChange={(e) => setContactName(e.target.value)} style={INPUT_STYLE} />
        <input required placeholder="Role at venue *" value={contactRole} onChange={(e) => setContactRole(e.target.value)} style={INPUT_STYLE} />
        <input required type="email" placeholder="Work email *" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} style={INPUT_STYLE} />
        <input placeholder="Phone (optional)" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} style={INPUT_STYLE} />
        <input required type="url" placeholder="Evidence link (venue, ticketing, or business page) *" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} style={INPUT_STYLE} />
        <textarea rows={3} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} style={INPUT_STYLE} />

        {error ? <p style={{ margin: 0, color: "var(--danger)", fontSize: "var(--text-sm)" }}>{error}</p> : null}

        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit claim"}
        </Button>
      </form>
    </Card>
  );
}
