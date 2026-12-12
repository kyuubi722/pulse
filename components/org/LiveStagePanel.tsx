"use client";
// OWNER: dev4. Now on stage controls and per-row set time edits ported from OrgStageUndo.dc.html and OrgSetTimes.dc.html.

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CrowdLevel, EventRow, StatusResult } from "@/lib/types";
import type { LiveSetView } from "@/server/events";
import { defaultEventDate, resolveSetWindow } from "./eventForm";
import "./org.css";

interface Props {
  venueId: string;
  venueName: string;
  event: EventRow | null;
  initialSets: LiveSetView[];
  initialVenueStatus: CrowdLevel | null;
  demoMode: boolean;
}

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Bucharest",
  });

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function LiveStagePanel({ venueId, venueName, event, initialSets, initialVenueStatus, demoMode }: Props) {
  const [currentEvent, setCurrentEvent] = useState<EventRow | null>(event);
  const [sets, setSets] = useState<LiveSetView[]>(initialSets);
  const [venueStatus, setVenueStatus] = useState<CrowdLevel | null>(initialVenueStatus);
  const [savingStatus, setSavingStatus] = useState<CrowdLevel | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closingEvent, setClosingEvent] = useState(false);
  const [timeEdits, setTimeEdits] = useState<Record<string, { start: string; end: string }>>(() =>
    Object.fromEntries(initialSets.map((s) => [s.id, { start: hhmm(s.startsAt), end: hhmm(s.endsAt) }])),
  );
  const [busySetId, setBusySetId] = useState<string | null>(null);
  const [savingTimeId, setSavingTimeId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{ artistName: string; prevLiveId: string | null } | null>(null);

  useEffect(() => {
    if (!undoToast) return;
    const t = setTimeout(() => setUndoToast(null), 5000);
    return () => clearTimeout(t);
  }, [undoToast]);

  const liveSet = sets.find((s) => s.status === "live");
  const upNext = sets.find((s) => s.status === "scheduled");

  const updateVenueStatus = async (level: CrowdLevel) => {
    if (!currentEvent) return;
    setError(null);
    setMessage(null);
    setSavingStatus(level);
    try {
      const res = await fetch("/api/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: currentEvent.id, level }),
      });
      const data = (await res.json().catch(() => null)) as (StatusResult & { error?: string }) | null;
      if (!res.ok || !data?.ok) {
        if (data?.reason === "event_not_open") throw new Error("Open the event before setting Venue says.");
        if (data?.reason === "not_allowed") throw new Error("You do not have permission for this venue.");
        throw new Error(data?.error ?? `Could not set venue status (${res.status})`);
      }
      setVenueStatus(level);
      setMessage(`Venue says: ${level[0].toUpperCase()}${level.slice(1)}`);
    } catch (err) {
      setError((err as Error).message || "Could not set venue status.");
    } finally {
      setSavingStatus(null);
    }
  };

  const handleCloseEvent = async () => {
    if (!currentEvent) return;
    setError(null);
    setMessage(null);
    setClosingEvent(true);
    try {
      const res = await fetch("/api/events/close", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: currentEvent.id }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Could not close event (${res.status})`);
      }
      const closed = (await res.json()) as EventRow;
      setCurrentEvent(closed);
      setConfirmClose(false);
      setMessage(`${closed.title} closed.`);
    } catch (err) {
      setError((err as Error).message || "Could not close event.");
    } finally {
      setClosingEvent(false);
    }
  };

  const putOnStage = async (targetSetId: string, recordUndo = true) => {
    setError(null);
    setMessage(null);
    const prevLive = sets.find((s) => s.status === "live");
    const target = sets.find((s) => s.id === targetSetId);
    if (!target) return;

    setBusySetId(targetSetId);
    try {
      const res = await fetch("/api/sets/live", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ setId: targetSetId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Failed (${res.status})`);
      }

      setSets((prev) =>
        prev.map((s) => {
          if (s.id === targetSetId) return { ...s, status: "live" };
          if (s.status === "live") return { ...s, status: "done" };
          return s;
        }),
      );

      if (recordUndo) {
        setUndoToast({ artistName: target.artistName, prevLiveId: prevLive?.id ?? null });
      } else {
        setUndoToast(null);
      }
    } catch (err) {
      setError((err as Error).message || "Could not update stage status.");
    } finally {
      setBusySetId(null);
    }
  };

  const saveSetTime = async (set: LiveSetView) => {
    if (!currentEvent) return;
    setError(null);
    setMessage(null);
    const edit = timeEdits[set.id];
    if (!edit || !HHMM_RE.test(edit.start) || !HHMM_RE.test(edit.end)) {
      setError("Set times must be HH:MM (24-hour).");
      return;
    }

    const eventDate = defaultEventDate(new Date(currentEvent.startsAt));
    const doorsTime = hhmm(currentEvent.startsAt);
    const win = resolveSetWindow(eventDate, doorsTime, edit.start, edit.end);

    setSavingTimeId(set.id);
    try {
      const res = await fetch("/api/sets/time", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ setId: set.id, startsAt: win.startsAt, endsAt: win.endsAt }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Failed (${res.status})`);
      }
      const data = (await res.json()) as { followerCount: number };
      setSets((prev) =>
        prev.map((s) => (s.id === set.id ? { ...s, startsAt: win.startsAt, endsAt: win.endsAt } : s)),
      );
      setMessage(`Changes sent to ${data.followerCount} ${data.followerCount === 1 ? "follower" : "followers"}`);
    } catch (err) {
      setError((err as Error).message || "Could not update set times.");
    } finally {
      setSavingTimeId(null);
    }
  };

  return (
    <section className="org">
      <header className="org__header">
        <div className="org__topbar">
          <Link href={`/org/${venueId}`} className="org__back" aria-label="Back">
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        </div>
        <h1 className="org__title">Live stage</h1>
        <span className="org__sub">
          {(currentEvent?.title ?? "no active event").toLowerCase()} · {venueName.toLowerCase()}
          {demoMode ? " · demo data" : ""}
        </span>
      </header>

      {!currentEvent ? (
        <div className="org__empty">
          <span className="org__switch-title">No event yet for {venueName}</span>
          <span className="org__switch-hint">Create an event first to run live sets and venue status.</span>
          <Link href={`/org/${venueId}/events`} className="org__cta-link">
            Create an event
          </Link>
        </div>
      ) : (
        <>
          <div className="org__stage-hero">
            <div className="org__stage-now">
              <span className="org__label">on stage now</span>
              <span className="org__stage-artist">{liveSet ? liveSet.artistName : "Nobody live yet"}</span>
              {liveSet && <span className="org__stage-until">until {hhmm(liveSet.endsAt)}</span>}
            </div>

            {upNext && (
              <div className="org__stage-next">
                <div className="org__switch-text">
                  <span className="org__label">up next</span>
                  <span className="org__stage-next-name">{upNext.artistName}</span>
                </div>
                <span className="org__stage-until">{hhmm(upNext.startsAt)}</span>
              </div>
            )}
          </div>

          {undoToast && (
            <div className="org__toast" role="status" aria-live="polite">
              <div className="org__toast-body">
                <span>{undoToast.artistName} is on stage · public pages updated</span>
                {undoToast.prevLiveId && (
                  <button
                    type="button"
                    className="org__icon-btn"
                    onClick={() => putOnStage(undoToast.prevLiveId!, false)}
                  >
                    Undo
                  </button>
                )}
              </div>
              <div className="org__toast-bar" aria-hidden="true">
                <div className="org__toast-fill" />
              </div>
            </div>
          )}

          {error && (
            <div className="org__status org__status--error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="org__status org__status--ok" role="status">
              {message}
            </div>
          )}

          <div className="org__venue-status">
            <span className="org__label">venue says (optional)</span>
            <span className="org__switch-hint">
              {currentEvent.status === "open"
                ? "Shown on the map labelled “Venue says”."
                : "Event is not open yet — switch Open tonight on to set Venue says."}
            </span>
            <div className="org__chips" role="group" aria-label="Venue says crowd level">
              {(["quiet", "busy", "packed"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`org__chip org__chip--${level}`}
                  aria-pressed={venueStatus === level}
                  disabled={currentEvent.status !== "open" || savingStatus !== null}
                  onClick={() => updateVenueStatus(level)}
                >
                  {savingStatus === level ? "..." : level[0].toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="org__lineup">
            <span className="org__lineup-head">
              lineup · {sets.length} {sets.length === 1 ? "set" : "sets"}
            </span>

            {sets.length === 0 && (
              <div className="org__empty">
                <span className="org__switch-hint">No sets on this event yet.</span>
                <Link
                  href={`/org/${venueId}/events?eventId=${encodeURIComponent(currentEvent.id)}`}
                  className="org__link-btn"
                >
                  Add lineup sets
                </Link>
              </div>
            )}

            {sets.map((s) => {
              const edit = timeEdits[s.id] ?? { start: hhmm(s.startsAt), end: hhmm(s.endsAt) };
              const isLive = s.status === "live";
              return (
                <div key={s.id} className="org__set-row">
                  <div className="org__set-head">
                    <div className="org__picked-name">
                      <span className="org__set-artist">{s.artistName}</span>
                      <span
                        className={`org__badge ${isLive ? "org__badge--live" : s.status === "done" ? "org__badge--done" : ""}`}
                      >
                        {s.status}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="org__chip"
                      style={{ flex: "none", padding: "0 14px" }}
                      aria-pressed={isLive}
                      disabled={isLive || busySetId === s.id}
                      onClick={() => putOnStage(s.id)}
                    >
                      {busySetId === s.id ? "Updating..." : isLive ? "On stage" : "Now on stage"}
                    </button>
                  </div>

                  <div className="org__set-times">
                    <label className="sr" htmlFor={`live-start-${s.id}`}>
                      {s.artistName} start
                    </label>
                    <input
                      id={`live-start-${s.id}`}
                      type="text"
                      inputMode="numeric"
                      className="org__input org__input--mono org__set-time-input"
                      value={edit.start}
                      onChange={(e) =>
                        setTimeEdits((prev) => ({ ...prev, [s.id]: { ...edit, start: e.target.value } }))
                      }
                    />
                    <span className="org__sub">–</span>
                    <label className="sr" htmlFor={`live-end-${s.id}`}>
                      {s.artistName} end
                    </label>
                    <input
                      id={`live-end-${s.id}`}
                      type="text"
                      inputMode="numeric"
                      className="org__input org__input--mono org__set-time-input"
                      value={edit.end}
                      onChange={(e) =>
                        setTimeEdits((prev) => ({ ...prev, [s.id]: { ...edit, end: e.target.value } }))
                      }
                    />
                    <button
                      type="button"
                      className="org__icon-btn"
                      disabled={savingTimeId === s.id}
                      onClick={() => saveSetTime(s)}
                    >
                      {savingTimeId === s.id ? "Saving..." : "Save time"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {currentEvent.status === "open" && (
            <div className="org__cta">
              {!confirmClose ? (
                <button
                  type="button"
                  className="org__btn org__btn--secondary"
                  onClick={() => setConfirmClose(true)}
                >
                  Close event
                </button>
              ) : (
                <div className="org__confirm" role="alertdialog" aria-label="Confirm closing event">
                  <span className="org__switch-title">Close {currentEvent.title}?</span>
                  <span className="org__switch-hint">
                    Ends the night and removes the event from the live map.
                  </span>
                  <div className="org__row">
                    <button
                      type="button"
                      className="org__btn org__btn--danger"
                      disabled={closingEvent}
                      onClick={handleCloseEvent}
                    >
                      {closingEvent ? "Closing..." : "Confirm close event"}
                    </button>
                    <button
                      type="button"
                      className="org__btn org__btn--secondary"
                      onClick={() => setConfirmClose(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
