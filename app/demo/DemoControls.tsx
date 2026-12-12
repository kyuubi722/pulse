"use client";

// OWNER: dev5.
import { useState } from "react";
import { Button, Icon, SectionHeader } from "@/components/ui";

const PRESETS = [
  { label: "21:30 (Doors)", iso: "2026-12-12T21:30:00+02:00" },
  { label: "23:30 (Peak)", iso: "2026-12-12T23:30:00+02:00" },
  { label: "01:30 (Late)", iso: "2026-12-13T01:30:00+02:00" },
];

export function DemoControls({ initialNow }: { initialNow: string }) {
  const [currentNow, setCurrentNow] = useState(initialNow);
  const [clockInput, setClockInput] = useState("2026-12-12T23:30:00+02:00");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function callDemo(payload: { action: "clock" | "replay" | "reset"; clock?: string | null }) {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; now?: string; message?: string; error?: string };
      if (data.now) setCurrentNow(data.now);
      setStatus(data.message ?? data.error ?? (data.ok ? "Done" : "Failed"));
    } catch {
      setStatus("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="demo-panel">
      <span className="demo-mode">DEMO_MODE · not shown to users</span>

      <div className="demo-section">
        <SectionHeader title="Demo clock" />
        <p className="demo-now">
          Current <code>now()</code>: <code>{currentNow}</code>
        </p>
        <form
          className="demo-clock"
          onSubmit={(e) => {
            e.preventDefault();
            void callDemo({ action: "clock", clock: clockInput.trim() || null });
          }}
        >
          <div className="ui-field">
            <label className="ui-label" htmlFor="demo-clock">
              Clock time
            </label>
            <input
              id="demo-clock"
              className="ui-input"
              type="text"
              value={clockInput}
              onChange={(e) => setClockInput(e.target.value)}
              aria-label="Demo clock ISO timestamp"
            />
          </div>
          <Button type="submit" variant="secondary" size="lg" disabled={busy}>
            <Icon name="clock" size={20} />
            Set clock
          </Button>
        </form>
      </div>

      <div className="demo-presets">
        <SectionHeader title="Preset times" />
        <div className="ui-chips">
          {PRESETS.map((p) => (
            <button
              key={p.iso}
              type="button"
              className="ui-chip"
              disabled={busy}
              onClick={() => {
                setClockInput(p.iso);
                void callDemo({ action: "clock", clock: p.iso });
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="ui-chip"
            disabled={busy}
            onClick={() => void callDemo({ action: "clock", clock: null })}
          >
            Use real time
          </button>
        </div>
      </div>

      {status ? <p className="demo-status">{status}</p> : null}

      <div className="demo-bar">
        <Button variant="secondary" size="lg" disabled={busy} onClick={() => void callDemo({ action: "reset" })}>
          Reset demo
        </Button>
        <Button variant="primary" size="lg" disabled={busy} onClick={() => void callDemo({ action: "replay" })}>
          <Icon name="replay" size={20} />
          Replay hero event
        </Button>
      </div>
    </div>
  );
}
