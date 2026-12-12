"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Icon } from "@/components/ui";

type Going = { going: boolean; count: number; busy: boolean; error: boolean; toggle: () => void };
const Ctx = createContext<Going | null>(null);

// Holds the I'm going state so the count (next to the level) and the button (in the action bar) stay in step.
export function GoingProvider({ eventId, initialCount, children }: { eventId: string; initialCount: number; children: React.ReactNode }) {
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

  return <Ctx.Provider value={{ going, count, busy, error, toggle }}>{children}</Ctx.Provider>;
}

function useGoing(): Going {
  const v = useContext(Ctx);
  if (!v) throw new Error("GoingProvider missing");
  return v;
}

export function GoingCount() {
  const { count } = useGoing();
  return <span className="plevel__going" aria-live="polite">{count} going</span>;
}

export function GoingButton() {
  const { going, busy, error, toggle } = useGoing();
  return (
    <>
      {error && <span className="pbar__error" role="alert">Could not update. Try again.</span>}
      <button type="button" className={`pulse-btn pulse-btn--lg ${going ? "pulse-btn--secondary" : "pulse-btn--primary"}`} aria-pressed={going} disabled={busy} onClick={toggle}>
        <Icon name="check" size={20} />
        {going ? "You're going" : "I'm going"}
      </button>
    </>
  );
}
