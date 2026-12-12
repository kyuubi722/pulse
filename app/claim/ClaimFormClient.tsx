"use client";

// OWNER: dev5.
import Link from "next/link";
import { useState } from "react";
import { Button, Icon, ScreenTitle, SectionHeader, Tag } from "@/components/ui";
import type { ClaimRequest, Venue } from "@/lib/types";
import { submittedLabel } from "./format";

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

  const venueName = (id?: string) => venues.find((v) => v.id === id)?.name ?? id ?? "";
  const selected = venues.find((v) => v.id === venueId);

  if (claim?.status === "pending") {
    return (
      <div className="claim claim-done">
        <div className="claim-result">
          <span aria-hidden="true" className="claim-result__ico">
            <Icon name="check" size={28} />
          </span>
          <h1>Claim submitted</h1>
          <p className="claim-result__sub">Under review, usually 1 to 2 business days.</p>
          <dl className="claim-facts">
            <div>
              <dt>Venue</dt>
              <dd>{claim.newVenue ? claim.newVenue.name : venueName(claim.venueId)}</dd>
            </div>
            {claim.newVenue ? (
              <div>
                <dt>Address</dt>
                <dd>{claim.newVenue.address}</dd>
              </div>
            ) : null}
            <div>
              <dt>Submitted</dt>
              <dd className="num">{submittedLabel(claim.createdAt)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <Tag tone="ember">Pending</Tag>
              </dd>
            </div>
          </dl>
        </div>
        <div className="claim-bar">
          <Link href="/map" className="pulse-btn pulse-btn--primary pulse-btn--lg">
            Back to map
          </Link>
        </div>
      </div>
    );
  }

  if (claim?.status === "approved") {
    return (
      <div className="claim claim-done">
        <div className="claim-result">
          <span aria-hidden="true" className="claim-result__ico">
            <Icon name="check" size={28} />
          </span>
          <h1>Venue claim approved</h1>
          {claim.reviewNote ? <p className="claim-result__sub">{claim.reviewNote}</p> : null}
          <dl className="claim-facts">
            {claim.venueId ? (
              <div>
                <dt>Venue</dt>
                <dd>{claim.newVenue ? claim.newVenue.name : venueName(claim.venueId)}</dd>
              </div>
            ) : null}
            <div>
              <dt>Status</dt>
              <dd>
                <Tag tone="accent">Approved</Tag>
              </dd>
            </div>
          </dl>
          {inviteUrl ? (
            <p className="claim-invite">
              Invite link: <code>{inviteUrl}</code>
            </p>
          ) : null}
        </div>
        {claim.venueId ? (
          <div className="claim-bar">
            <Button
              variant="secondary"
              size="lg"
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
            <Link href={`/org/${claim.venueId}`} className="pulse-btn pulse-btn--primary pulse-btn--lg">
              Open organizer area
            </Link>
          </div>
        ) : null}
      </div>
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
    <div className="claim">
      <ScreenTitle title="Claim venue" sub="Claim an existing venue or add a missing one." />

      {claim?.status === "rejected" ? (
        <div className="ui-notice claim-notice">
          <strong>Previous claim rejected</strong>
          {claim.reviewNote ? <p>{claim.reviewNote}</p> : null}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        <div className="claim-list">
          {notListed ? null : (
            <div className="claim-pick">
              <span aria-hidden="true" className="claim-ico">
                <Icon name="pin" size={19} />
              </span>
              <span aria-hidden="true" className="claim-pick__main">
                <span className="claim-pick__name">{selected?.name ?? "Choose a venue"}</span>
                {selected?.address ? <span className="claim-pick__addr">{selected.address}</span> : null}
              </span>
              <span aria-hidden="true" className="claim-pick__chev">
                <Icon name="chevronDown" size={18} />
              </span>
              <select
                aria-label="Venue"
                className="claim-pick__select"
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="claim-toggle">
            <span aria-hidden="true" className="claim-ico">
              <Icon name="plus" size={19} />
            </span>
            <span className="claim-toggle__text">Venue not listed? Add it</span>
            <input
              type="checkbox"
              className="sr"
              checked={notListed}
              onChange={(e) => setNotListed(e.target.checked)}
            />
            <span aria-hidden="true" className="claim-check">
              <Icon name="check" size={16} strokeWidth={2.4} />
            </span>
          </label>
        </div>

        <div className="claim-section">
          <SectionHeader title="Claim details" />
          <p className="claim-hint">Pulse team reviewers verify every claim before granting organizer access.</p>
          <div className="claim-fields">
            {notListed ? (
              <>
                <div className="ui-field">
                  <label className="ui-label" htmlFor="claim-vn">Venue name *</label>
                  <input id="claim-vn" className="ui-input" required value={newVenueName} onChange={(e) => setNewVenueName(e.target.value)} />
                </div>
                <div className="ui-field">
                  <label className="ui-label" htmlFor="claim-va">Venue address *</label>
                  <input id="claim-va" className="ui-input" required value={newVenueAddress} onChange={(e) => setNewVenueAddress(e.target.value)} />
                </div>
                <div className="claim-pair">
                  <div className="ui-field">
                    <label className="ui-label" htmlFor="claim-lat">Map pin lat (optional)</label>
                    <input id="claim-lat" className="ui-input" value={newVenueLat} onChange={(e) => setNewVenueLat(e.target.value)} />
                  </div>
                  <div className="ui-field">
                    <label className="ui-label" htmlFor="claim-lng">Map pin lng (optional)</label>
                    <input id="claim-lng" className="ui-input" value={newVenueLng} onChange={(e) => setNewVenueLng(e.target.value)} />
                  </div>
                </div>
              </>
            ) : null}
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-cn">Contact name *</label>
              <input id="claim-cn" className="ui-input" required value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </div>
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-rv">Role at venue *</label>
              <input id="claim-rv" className="ui-input" required value={contactRole} onChange={(e) => setContactRole(e.target.value)} />
            </div>
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-we">Work email *</label>
              <input id="claim-we" className="ui-input" required type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            </div>
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-ph">Phone (optional)</label>
              <input id="claim-ph" className="ui-input" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-ev">Evidence link (venue, ticketing, or business page) *</label>
              <input id="claim-ev" className="ui-input" required type="url" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} />
            </div>
            <div className="ui-field">
              <label className="ui-label" htmlFor="claim-nt">Note (optional)</label>
              <textarea id="claim-nt" className="ui-input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
        </div>

        {error ? <p className="claim-error">{error}</p> : null}

        <div className="claim-bar">
          <Button type="submit" variant="primary" size="lg" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit claim"}
          </Button>
        </div>
      </form>
    </div>
  );
}
