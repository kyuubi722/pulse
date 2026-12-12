"use client";

// OWNER: dev5.
import { useState } from "react";
import { Button, Card } from "@/components/ui";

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
    <Card style={{ display: "grid", gap: "var(--space-4)" }}>
      <div>
        <h2 style={{ margin: 0, fontSize: "var(--text-lg)" }}>Demo clock &amp; replay</h2>
        <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: "var(--text-sm)" }}>
          Current <code>now()</code>: <code>{currentNow}</code>
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
        {PRESETS.map((p) => (
          <Button
            key={p.iso}
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => {
              setClockInput(p.iso);
              void callDemo({ action: "clock", clock: p.iso });
            }}
          >
            {p.label}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => void callDemo({ action: "clock", clock: null })}
        >
          Use real time
        </Button>
      </div>

      <form
        style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}
        onSubmit={(e) => {
          e.preventDefault();
          void callDemo({ action: "clock", clock: clockInput.trim() || null });
        }}
      >
        <input
          type="text"
          value={clockInput}
          onChange={(e) => setClockInput(e.target.value)}
          aria-label="Demo clock ISO timestamp"
          style={{
            flex: "1 1 220px",
            padding: "8px 12px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border-strong)",
            background: "var(--bg-elevated)",
          }}
        />
        <Button type="submit" variant="primary" size="md" disabled={busy}>
          Set clock
        </Button>
      </form>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
        <Button variant="primary" disabled={busy} onClick={() => void callDemo({ action: "replay" })}>
          Replay hero event
        </Button>
        <Button variant="danger" disabled={busy} onClick={() => void callDemo({ action: "reset" })}>
          Reset demo
        </Button>
      </div>

      {status ? (
        <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--fg-secondary)" }}>{status}</p>
      ) : null}
    </Card>
  );
}
