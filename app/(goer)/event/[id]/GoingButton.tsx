"use client";
import { useEffect, useRef, useState } from "react";

export function GoingButton({ eventId, initialCount, share }: { eventId: string; initialCount: number; share?: React.ReactNode }) {
  const [going, setGoing] = useState(false);
  const [count, setCount] = useState(initialCount);
  const changed = useRef(false);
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
      changed.current = true; setGoing(d.going); setCount(d.goingCount);
    } catch { setError(true); }
    setBusy(false);
  }

  return (
    <div className="gbtns">
      <div className="gbtns__row">
        <button type="button" className={going ? "gbtn gbtn--done" : "gbtn"} aria-pressed={going} disabled={busy} onClick={toggle}>
          {going && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg>}
          {going ? "You're going" : "I'm going"}
        </button>
        {share}
      </div>
      <span className="gnote" aria-live="polite"><span key={count} className={changed.current ? "pulse-tick" : undefined}>{count}</span> going</span>
      {error && <span className="gnote" role="alert">Could not update. Try again.</span>}
    </div>
  );
}
