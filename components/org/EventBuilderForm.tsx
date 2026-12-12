"use client";
// OWNER: dev4. Event builder UI ported from OrgEvent.dc.html and OrgLineup.dc.html (v2).

import Link from "next/link";
import { useRef, useState } from "react";
import type { Artist, EventRow } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ScreenTitle, SectionHeader } from "@/components/ui/parts";
import { ArtistPicker } from "./ArtistPicker";
import { buildEventPayload, validateEventForm, type EventFormInput, type LineupDraftRow } from "./eventForm";
import "./org.css";

interface Props {
  venueId: string;
  venueName: string;
  defaultCapacity: number;
  initialDate: string;
  demoMode: boolean;
  initialForm?: EventFormInput;
  missingEventNotice?: boolean;
}

function emptySet(index: number, seq = index + 1): LineupDraftRow {
  const slots = [
    ["22:00", "23:30"],
    ["23:30", "01:00"],
    ["01:00", "02:30"],
    ["02:30", "04:00"],
  ];
  const [startTime, endTime] = slots[index] ?? ["04:00", "05:30"];
  return {
    id: `draft-s-${seq}`,
    artistId: "",
    artistName: "",
    startTime,
    endTime,
  };
}

export function EventBuilderForm({
  venueId,
  venueName,
  defaultCapacity,
  initialDate,
  demoMode,
  initialForm,
  missingEventNotice,
}: Props) {
  const editingEventId = initialForm?.eventId;
  const wasOriginallyOpen = Boolean(initialForm?.openTonight);
  const [title, setTitle] = useState(initialForm?.title ?? "");
  const [date, setDate] = useState(initialForm?.date ?? initialDate);
  const [doorsTime, setDoorsTime] = useState(initialForm?.doorsTime ?? "22:00");
  const [endsTime, setEndsTime] = useState(initialForm?.endsTime ?? "05:00");
  const [capacity, setCapacity] = useState(initialForm?.capacity ?? String(defaultCapacity));
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [entry, setEntry] = useState<"free" | "ticketed">(initialForm?.entry ?? "free");
  const [minAge, setMinAge] = useState(initialForm?.minAge ?? "18");
  const [ticketUrl, setTicketUrl] = useState(initialForm?.ticketUrl ?? "");
  const [openTonight, setOpenTonight] = useState(initialForm?.openTonight ?? true);
  const [sets, setSets] = useState<LineupDraftRow[]>(initialForm?.sets ?? [emptySet(0, 1)]);
  const nextRowSeq = useRef((initialForm?.sets.length ?? 1) + 1);

  const [submitting, setSubmitting] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [closing, setClosing] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedEvent, setSavedEvent] = useState<EventRow | null>(null);
  const [duplicatedEvent, setDuplicatedEvent] = useState<EventRow | null>(null);

  const updateSet = (idx: number, patch: Partial<LineupDraftRow>) => {
    setSets((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const selectArtist = (idx: number, artist: Artist) => {
    updateSet(idx, {
      artistId: artist.id,
      artistName: artist.name,
      artistPending: Boolean(artist.pending),
    });
  };

  const addSet = () => {
    const seq = nextRowSeq.current++;
    setSets((prev) => [...prev, emptySet(prev.length, seq)]);
  };

  const removeSet = (idx: number) => {
    setSets((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitValidated = async () => {
    setError(null);
    setSavedEvent(null);

    const formInput: EventFormInput = {
      eventId: editingEventId,
      venueId,
      title,
      date,
      doorsTime,
      endsTime,
      capacity,
      description,
      entry,
      minAge,
      ticketUrl,
      openTonight,
      sets,
    };

    const validationError = validateEventForm(formInput);
    if (validationError) {
      setError(validationError);
      return;
    }

    const generatedId = `ev-${venueId}-${Date.now().toString(36)}`;
    const payload = buildEventPayload(formInput, generatedId);

    setSubmitting(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Save failed (${res.status})`);
      }
      const saved = (await res.json()) as EventRow;
      setSavedEvent(saved);
      setConfirmUnpublish(false);
    } catch (err) {
      setError((err as Error).message || "Could not save event.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wasOriginallyOpen && !openTonight && !confirmUnpublish) {
      setConfirmUnpublish(true);
      return;
    }
    await submitValidated();
  };

  const handleCloseEvent = async () => {
    if (!editingEventId) return;
    setError(null);
    setClosing(true);
    try {
      const res = await fetch("/api/events/close", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: editingEventId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Close failed (${res.status})`);
      }
      const closed = (await res.json()) as EventRow;
      setSavedEvent(closed);
      setOpenTonight(false);
      setConfirmClose(false);
    } catch (err) {
      setError((err as Error).message || "Could not close event.");
    } finally {
      setClosing(false);
    }
  };

  const handleDuplicate = async () => {
    if (!editingEventId) return;
    setError(null);
    setDuplicatedEvent(null);
    setDuplicating(true);
    try {
      const res = await fetch("/api/events/duplicate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: editingEventId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Duplicate failed (${res.status})`);
      }
      const draft = (await res.json()) as EventRow;
      setDuplicatedEvent(draft);
    } catch (err) {
      setError((err as Error).message || "Could not duplicate event.");
    } finally {
      setDuplicating(false);
    }
  };

  return (
    <section className="org">
      <ScreenTitle
        title={editingEventId ? "Edit event" : "New event"}
        sub={`${venueName}${demoMode ? " · demo data" : ""}`}
      />

      {missingEventNotice && (
        <div className="org-status" role="status">
          That event was not found for {venueName}. Creating a new event instead.
        </div>
      )}

      <form className="org-form" onSubmit={handleSubmit} noValidate>
        <div className="ui-field">
          <label className="ui-label" htmlFor="ev-title">
            Event name
          </label>
          <input
            id="ev-title"
            type="text"
            className="ui-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Friday Late"
            required
          />
        </div>

        <div className="ui-field">
          <label className="ui-label" htmlFor="ev-date">
            Date
          </label>
          <input
            id="ev-date"
            type="date"
            className="ui-input num"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="org-pair">
          <div className="ui-field">
            <label className="ui-label" htmlFor="ev-doors">
              Doors
            </label>
            <input
              id="ev-doors"
              type="text"
              inputMode="numeric"
              className="ui-input num"
              value={doorsTime}
              onChange={(e) => setDoorsTime(e.target.value)}
              placeholder="22:00"
              required
            />
          </div>
          <div className="ui-field">
            <label className="ui-label" htmlFor="ev-ends">
              Ends
            </label>
            <input
              id="ev-ends"
              type="text"
              inputMode="numeric"
              className="ui-input num"
              value={endsTime}
              onChange={(e) => setEndsTime(e.target.value)}
              placeholder="05:00"
              required
            />
          </div>
        </div>

        <label className="org-switch" htmlFor="ev-open">
          <span className="org-switch__text">
            <span className="org-switch__title">Open tonight</span>
            <span className="org-switch__hint">
              {openTonight
                ? "Goes live on the map and Tonight list when saved."
                : "Saved as draft; hidden from the public map."}
            </span>
          </span>
          <input
            id="ev-open"
            type="checkbox"
            role="switch"
            className="org-sw"
            checked={openTonight}
            onChange={(e) => setOpenTonight(e.target.checked)}
          />
        </label>

        <fieldset className="org-seg">
          <legend className="ui-label">Entry type</legend>
          <div className="org-seg__track" role="group" aria-label="Entry type">
            <button
              type="button"
              className="org-seg__opt press"
              aria-pressed={entry === "free"}
              onClick={() => setEntry("free")}
            >
              Free
            </button>
            <button
              type="button"
              className="org-seg__opt press"
              aria-pressed={entry === "ticketed"}
              onClick={() => setEntry("ticketed")}
            >
              Ticketed
            </button>
          </div>
        </fieldset>

        <div className="ui-field org-gap">
          <label className="ui-label" htmlFor="ev-age">
            Minimum age
          </label>
          <input
            id="ev-age"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className="ui-input num"
            value={minAge}
            onChange={(e) => setMinAge(e.target.value)}
            placeholder="18"
          />
        </div>

        <div className="ui-field">
          <label className="ui-label" htmlFor="ev-ticket-url">
            {entry === "ticketed" ? "Buy link" : "Official venue page"}
          </label>
          <input
            id="ev-ticket-url"
            type="url"
            className="ui-input"
            value={ticketUrl}
            onChange={(e) => setTicketUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="ui-field">
          <label className="ui-label" htmlFor="ev-cap">
            Capacity
          </label>
          <input
            id="ev-cap"
            type="number"
            inputMode="numeric"
            min={1}
            className="ui-input num"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </div>

        <div className="ui-field">
          <label className="ui-label" htmlFor="ev-desc">
            Description
          </label>
          <textarea
            id="ev-desc"
            className="ui-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Genres, door notes, sound..."
          />
        </div>

        <div className="org-section">
          <SectionHeader title={`Lineup · ${sets.length} ${sets.length === 1 ? "set" : "sets"}`} />
        </div>

        {sets.length === 0 && <p className="org-hint">No sets added yet — tap Add set to build the lineup.</p>}

        {sets.map((row, idx) => (
          <div key={row.id} className="org-setcard">
            <ArtistPicker
              rowId={row.id}
              artistId={row.artistId}
              artistName={row.artistName}
              artistPending={row.artistPending}
              onSelect={(artist) => selectArtist(idx, artist)}
            />

            <div className="org-pair">
              <div className="ui-field">
                <label className="ui-label" htmlFor={`set-start-${row.id}`}>
                  Start
                </label>
                <input
                  id={`set-start-${row.id}`}
                  type="text"
                  inputMode="numeric"
                  className="ui-input num"
                  value={row.startTime}
                  onChange={(e) => updateSet(idx, { startTime: e.target.value })}
                  placeholder="HH:MM"
                  aria-label={`Set ${idx + 1} start`}
                />
              </div>
              <div className="ui-field">
                <label className="ui-label" htmlFor={`set-end-${row.id}`}>
                  End
                </label>
                <input
                  id={`set-end-${row.id}`}
                  type="text"
                  inputMode="numeric"
                  className="ui-input num"
                  value={row.endTime}
                  onChange={(e) => updateSet(idx, { endTime: e.target.value })}
                  placeholder="HH:MM"
                  aria-label={`Set ${idx + 1} end`}
                />
              </div>
            </div>

            <div className="org-setcard__foot">
              <span className="org-hint">Times use 24-hour HH:MM.</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeSet(idx)}
                aria-label={`Remove set ${idx + 1}`}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}

        <Button variant="secondary" size="lg" className="org-addset" onClick={addSet}>
          <Icon name="plus" size={18} />
          Add set
        </Button>

        {editingEventId && (
          <div className="org-actions">
            <Button variant="secondary" size="lg" disabled={duplicating} onClick={handleDuplicate}>
              {duplicating ? "Duplicating..." : "Duplicate for next week"}
            </Button>
            {wasOriginallyOpen && !confirmClose && (
              <Button variant="danger" size="lg" onClick={() => setConfirmClose(true)}>
                <Icon name="stop" size={18} strokeWidth={2} />
                Close event
              </Button>
            )}
          </div>
        )}

        {confirmClose && (
          <div className="org-confirm org-confirm--gap" role="alertdialog" aria-label="Confirm closing event">
            <span className="org-confirm__title">Close {title || "this event"}?</span>
            <span className="org-hint">This marks the event ended and removes it from the live map.</span>
            <div className="org-bar__row">
              <Button variant="danger" size="md" disabled={closing} onClick={handleCloseEvent}>
                {closing ? "Closing..." : "Confirm close event"}
              </Button>
              <Button variant="secondary" size="md" onClick={() => setConfirmClose(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="org-bar">
          {error && (
            <div className="org-status org-status--error" role="alert">
              {error}
            </div>
          )}

          {savedEvent && (
            <div className="org-status org-status--ok" role="status">
              Saved <strong>{savedEvent.title}</strong> ({savedEvent.status}) · ID <code>{savedEvent.id}</code>
            </div>
          )}

          {duplicatedEvent && (
            <div className="org-status org-status--ok" role="status">
              Draft created for next week: <strong>{duplicatedEvent.title}</strong> ·{" "}
              <Link href={`/org/${venueId}/events?eventId=${encodeURIComponent(duplicatedEvent.id)}`}>Open draft</Link>
            </div>
          )}

          {confirmUnpublish && (
            <div className="org-confirm" role="alertdialog" aria-label="Confirm taking event off map">
              <span className="org-confirm__title">Take this event off tonight&apos;s map?</span>
              <span className="org-hint">Switching Open tonight off hides this event from the map and Tonight list.</span>
              <div className="org-bar__row">
                <Button variant="danger" size="md" disabled={submitting} onClick={submitValidated}>
                  {submitting ? "Saving..." : "Confirm save as draft"}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setOpenTonight(true);
                    setConfirmUnpublish(false);
                  }}
                >
                  Keep open
                </Button>
              </div>
            </div>
          )}

          <div className="org-bar__row">
            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? "Saving..." : openTonight ? "Publish event" : "Save draft"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
