"use client";
import { useEffect, useState } from "react";

export function GoingButton({ eventId, initialCount }: { eventId: string; initialCount: number }) {
  const [going, setGoing] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/going?eventId=${encodeURIComponent(eventId)}`).then((r) => r.json()).then((d) => { setGoing(d.going); setCount(d.goingCount); }).catch(() => {});
  }, [eventId]);

  async function toggle() {
    setBusy(true); setError(false);
    try {
      const r = await fetch("/api/going", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ eventId, going: !going }) });
      const d = await r.json();
      if (!d.ok) throw new Error();
      setGoing(d.going); setCount(d.goingCount);
    } catch { setError(true); }
    setBusy(false);
  }

  return (
    <div className="going">
      <button type="button" className={going ? "btn" : "btn btn--ghost"} aria-pressed={going} disabled={busy} onClick={toggle}>{going ? "You're going" : "I'm going"}</button>
      <span className="card__line" aria-live="polite">{count} going</span>
      {error && <span className="card__line" role="alert">Could not update. Try again.</span>}
    </div>
  );
}
