"use client";

// OWNER: dev5.
import { useState } from "react";
import { Button, Icon, ScreenTitle, Tag } from "@/components/ui";
import type { ClaimRequest } from "@/lib/types";
import { shortUrl, timeAgo } from "./format";

export function ClaimsQueueClient({
  initialClaims,
  venueNames,
  nowIso,
}: {
  initialClaims: ClaimRequest[];
  venueNames: Record<string, string>;
  nowIso: string;
}) {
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

  return (
    <div className="adm">
      <ScreenTitle title="Claim review" sub={`${claims.length} pending`} />
      <div className="adm-list">
        {claims.length === 0 ? (
          <section className="adm-card">
            <p className="adm-empty">No pending claims in the queue.</p>
          </section>
        ) : null}

        {claims.map((claim) => {
          const name = claim.newVenue ? claim.newVenue.name : (claim.venueId && venueNames[claim.venueId]) || claim.venueId;
          const ago = timeAgo(claim.createdAt, nowIso);
          const noteId = `review-note-${claim.id}`;
          return (
            <section key={claim.id} className="adm-card" aria-labelledby={`claim-${claim.id}`}>
              <div className="adm-head">
                <span aria-hidden="true" className="adm-ico">
                  <Icon name={claim.newVenue ? "plus" : "pin"} size={19} />
                </span>
                <div className="adm-head__main">
                  <h2 id={`claim-${claim.id}`}>{name}</h2>
                  <p>
                    {claim.contactName}, {claim.contactRole}
                    {ago ? `, submitted ${ago}` : ""}
                  </p>
                </div>
                <Tag tone="ember">{claim.status}</Tag>
              </div>

              <div className="adm-details">
                {claim.newVenue ? (
                  <span>
                    New venue. Address: {claim.newVenue.address}
                    {claim.newVenue.lat !== undefined && claim.newVenue.lng !== undefined
                      ? ` (${claim.newVenue.lat}, ${claim.newVenue.lng})`
                      : ""}
                  </span>
                ) : null}
                <span>
                  Email: {claim.contactEmail}
                  {claim.contactPhone ? ` • Phone: ${claim.contactPhone}` : ""}
                </span>
                {claim.note ? <span>Note: {claim.note}</span> : null}
              </div>

              <a className="adm-evidence" href={claim.evidenceUrl} target="_blank" rel="noreferrer">
                <Icon name="link" size={18} />
                <span>Evidence link: {shortUrl(claim.evidenceUrl)}</span>
              </a>

              <div className="ui-field adm-note">
                <label className="ui-label" htmlFor={noteId}>
                  Review note (optional)
                </label>
                <textarea
                  id={noteId}
                  className="ui-input"
                  rows={2}
                  value={notes[claim.id] ?? ""}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))}
                />
              </div>

              <div className="adm-actions">
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={busyId === claim.id}
                  onClick={() => void decide(claim.id, "rejected")}
                >
                  Reject
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={busyId === claim.id}
                  onClick={() => void decide(claim.id, "approved")}
                >
                  Approve
                </Button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
