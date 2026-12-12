"use client";
// OWNER: dev4. Now on stage controls and per-row set time edits, v2 look from OrgLive, OrgLiveUndo and OrgClosed.dc.html.

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CrowdLevel, EventRow, SetRow, StatusResult } from "@/lib/types";
import type { LiveSetView } from "@/server/events";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { LEVEL_LABEL, LevelBars } from "@/components/ui/Level";
import { ScreenTitle, SectionHeader, Tag } from "@/components/ui/parts";
import { defaultEventDate, resolveSetWindow } from "./eventForm";
import { setProgress } from "./orgView";
import "./org.css";

interface Props {
  venueId: string;
  venueName: string;
  event: EventRow | null;
  initialSets: LiveSetView[];
  initialVenueStatus: CrowdLevel | null;
  demoMode: boolean;
  nowIso: string;
}

const SET_STATUS: Record<SetRow["status"], string> = { scheduled: "Scheduled", live: "Live", done: "Done" };

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Bucharest",
  });

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function LiveStagePanel({ venueId, venueName, event, initialSets, initialVenueStatus, demoMode, nowIso }: Props) {
  const [clockMs, setClockMs] = useState(() => Date.parse(nowIso));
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
    const offset = Date.parse(nowIso) - Date.now();
    const tick = () => setClockMs(Date.now() + offset);
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [nowIso]);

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

  const isOpen = currentEvent?.status === "open";
  const isClosed = currentEvent?.status === "ended";
  const progress = liveSet ? setProgress(liveSet.startsAt, liveSet.endsAt, clockMs) : null;

  return (
    <section className="org">
      <ScreenTitle
        title="Live stage"
        sub={`${currentEvent ? `${currentEvent.title} · ` : ""}${venueName}${demoMode ? " · demo data" : ""}`}
      />

      {!currentEvent ? (
        <div className="org-empty org-stage">
          <span className="org-empty__title">No event yet for {venueName}</span>
          <span className="org-hint">Create an event first to run live sets and venue status.</span>
          <Link href={`/org/${venueId}/events`} className="pulse-btn pulse-btn--primary pulse-btn--lg pulse-btn--block">
            Create an event
          </Link>
        </div>
      ) : (
        <>
          {isClosed ? (
            <section aria-label="Night closed" className="org-stage">
              <span className="org-stage__label">
                <Icon name="lock" size={16} />
                Night closed
              </span>
              <div className="org-stage__now">
                <span className="org-stage__name org-stage__name--closed">{currentEvent.title}</span>
              </div>
              <div className="org-stage__sub">{venueName}</div>
            </section>
          ) : (
            <section aria-label="Now on stage" className="org-stage">
              <span className={liveSet ? "org-stage__label org-stage__label--live" : "org-stage__label"}>
                {liveSet ? "Now on stage" : "On stage"}
              </span>
              <div className="org-stage__now">
                <span className="org-stage__name">{liveSet ? liveSet.artistName : "Nobody live yet"}</span>
                {liveSet && <span className="org-stage__until">until {hhmm(liveSet.endsAt)}</span>}
              </div>
              {liveSet && progress !== null && (
                <>
                  <div className="org-progress" aria-hidden="true">
                    <div className="org-progress__fill" style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                  <div className="org-progress__times">
                    <span>{hhmm(liveSet.startsAt)}</span>
                    <span>{hhmm(liveSet.endsAt)}</span>
                  </div>
                </>
              )}
              {upNext && (
                <>
                  <div className="org-stage__next">
                    Next: <strong>{upNext.artistName}</strong> · {hhmm(upNext.startsAt)}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    className="pulse-btn--block"
                    disabled={busySetId === upNext.id}
                    onClick={() => putOnStage(upNext.id)}
                  >
                    {busySetId === upNext.id ? "Updating..." : `Put ${upNext.artistName} on stage`}
                  </Button>
                </>
              )}
            </section>
          )}

          {undoToast && (
            <div className="org-toast" role="status" aria-live="polite">
              <span className="org-toast__text">{undoToast.artistName} is on stage · public pages updated</span>
              {undoToast.prevLiveId && (
                <button
                  type="button"
                  className="org-toast__undo press"
                  onClick={() => putOnStage(undoToast.prevLiveId!, false)}
                >
                  Undo
                </button>
              )}
              <span className="org-toast__timer" aria-hidden="true" />
            </div>
          )}

          {error && (
            <div className="org-status org-status--error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="org-status org-status--ok" role="status">
              {message}
            </div>
          )}

          <div className="org-section">
            <SectionHeader title="Venue says crowd level" />
          </div>
          <div className="org-levels" role="group" aria-label="Venue says crowd level">
            {(["quiet", "busy", "packed"] as const).map((level) => (
              <button
                key={level}
                type="button"
                className="org-level-btn press"
                aria-pressed={venueStatus === level}
                disabled={!isOpen || savingStatus !== null}
                onClick={() => updateVenueStatus(level)}
              >
                <LevelBars level={level} />
                {savingStatus === level ? "..." : LEVEL_LABEL[level]}
              </button>
            ))}
          </div>
          <p className="org-hint org-levels__hint">
            {isOpen
              ? "Shown on the map labelled “Venue says”."
              : isClosed
                ? "Venue says buttons are off while the night is closed."
                : "Event is not open yet — switch Open tonight on to set Venue says."}
          </p>

          {isClosed && (
            <div className="org-info">
              <Icon name="info" size={20} />
              <span>{currentEvent.title} is closed. It’s off the map and Tonight list.</span>
            </div>
          )}

          {isOpen && (
            <div className="org-close">
              {!confirmClose ? (
                <Button variant="danger" size="lg" className="pulse-btn--block" onClick={() => setConfirmClose(true)}>
                  <Icon name="stop" size={18} strokeWidth={2} />
                  Close the night
                </Button>
              ) : (
                <div className="org-confirm" role="alertdialog" aria-label="Confirm closing event">
                  <span className="org-confirm__title">Close {currentEvent.title}?</span>
                  <span className="org-hint">Ends the night and removes the event from the live map.</span>
                  <div className="org-bar__row">
                    <Button variant="danger" size="md" disabled={closingEvent} onClick={handleCloseEvent}>
                      {closingEvent ? "Closing..." : "Confirm close event"}
                    </Button>
                    <Button variant="secondary" size="md" onClick={() => setConfirmClose(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="org-section org-section--sets">
            <SectionHeader title={`Set list · ${sets.length} ${sets.length === 1 ? "set" : "sets"}`} />
          </div>

          {sets.length === 0 && (
            <div className="org-empty">
              <span className="org-hint">No sets on this event yet.</span>
              <Link
                href={`/org/${venueId}/events?eventId=${encodeURIComponent(currentEvent.id)}`}
                className="pulse-btn pulse-btn--secondary pulse-btn--md"
              >
                Add lineup sets
              </Link>
            </div>
          )}

          {sets.map((s) => {
            const edit = timeEdits[s.id] ?? { start: hhmm(s.startsAt), end: hhmm(s.endsAt) };
            const isLive = s.status === "live";
            return (
              <div key={s.id} className="org-setcard">
                <div className="org-setcard__head">
                  <span aria-hidden="true" className="org-avatar org-avatar--sm">
                    {s.artistName.trim().charAt(0) || "?"}
                  </span>
                  <span className="org-setcard__name">
                    <span>{s.artistName}</span>
                    <Tag tone={isLive ? "accent" : "default"}>{SET_STATUS[s.status]}</Tag>
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-pressed={isLive}
                    disabled={isLive || busySetId === s.id}
                    onClick={() => putOnStage(s.id)}
                  >
                    {busySetId === s.id ? "Updating..." : isLive ? "On stage" : "Now on stage"}
                  </Button>
                </div>

                <div className="org-pair">
                  <div className="ui-field">
                    <label className="ui-label" htmlFor={`live-start-${s.id}`}>
                      Start
                    </label>
                    <input
                      id={`live-start-${s.id}`}
                      type="text"
                      inputMode="numeric"
                      aria-label={`${s.artistName} start`}
                      className="ui-input num"
                      placeholder="HH:MM"
                      value={edit.start}
                      onChange={(e) =>
                        setTimeEdits((prev) => ({ ...prev, [s.id]: { ...edit, start: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="ui-field">
                    <label className="ui-label" htmlFor={`live-end-${s.id}`}>
                      End
                    </label>
                    <input
                      id={`live-end-${s.id}`}
                      type="text"
                      inputMode="numeric"
                      aria-label={`${s.artistName} end`}
                      className="ui-input num"
                      placeholder="HH:MM"
                      value={edit.end}
                      onChange={(e) =>
                        setTimeEdits((prev) => ({ ...prev, [s.id]: { ...edit, end: e.target.value } }))
                      }
                    />
                  </div>
                </div>

                <div className="org-setcard__foot">
                  <span className="org-hint">Times use 24-hour HH:MM.</span>
                  <Button variant="secondary" size="md" disabled={savingTimeId === s.id} onClick={() => saveSetTime(s)}>
                    {savingTimeId === s.id ? "Saving..." : "Save time"}
                  </Button>
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
