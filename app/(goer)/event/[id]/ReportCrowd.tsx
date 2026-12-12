"use client";
import { useState } from "react";
import type { CrowdLevel } from "@/lib/types";
import { reportMessage } from "@/components/map/labels";

const LEVELS: { id: CrowdLevel; label: string }[] = [{ id: "quiet", label: "Quiet" }, { id: "busy", label: "Busy" }, { id: "packed", label: "Packed" }];
type State = { kind: "idle" } | { kind: "ask"; level: CrowdLevel } | { kind: "sending" } | { kind: "done" } | { kind: "fail"; msg: string };

export function ReportCrowd({ venueId }: { venueId: string }) {
  const [s, setS] = useState<State>({ kind: "idle" });

  function send(level: CrowdLevel) {
    if (!navigator.geolocation) { setS({ kind: "fail", msg: "This browser can't share a location, so it can't send a report." }); return; }
    setS({ kind: "sending" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        // The coordinates go to /api/reports only, for the distance check; nothing is stored.
        try {
          const r = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueId, level, lat: pos.coords.latitude, lng: pos.coords.longitude }) });
          const d = await r.json();
          setS(d.ok ? { kind: "done" } : { kind: "fail", msg: reportMessage(d.reason) });
        } catch { setS({ kind: "fail", msg: reportMessage(undefined) }); }
      },
      (err) => setS({ kind: "fail", msg: err.code === 1 ? "Pulse needs your location once to check you're at the venue. Allow it in your browser settings and try again. It isn't saved." : "Couldn't get your location. Try again." }),
      { maximumAge: 0, timeout: 10_000 },
    );
  }

  return (
    <div className="report">
      <h2 className="event__h">How busy is it?</h2>
      {(
        <>
          <div className="chips" role="group" aria-label="Report how busy it is">
            {LEVELS.map((l) => <button key={l.id} type="button" className="chip" disabled={s.kind === "sending"} onClick={() => setS({ kind: "ask", level: l.id })}>{l.label}</button>)}
          </div>
          {s.kind === "ask" && (
            <div className="state" role="dialog" aria-label="Location check">
              <p>To check you&apos;re at the venue, Pulse uses your location once. It&apos;s not stored.</p>
              <div className="event__actions">
                <button type="button" className="btn" onClick={() => send(s.level)}>Share location and send {s.level}</button>
                <button type="button" className="btn btn--ghost" onClick={() => setS({ kind: "idle" })}>Not now</button>
              </div>
            </div>
          )}
          {s.kind === "done" && <p className="state" role="status">Thanks, your report is in.</p>}
          {s.kind === "sending" && <p className="state" role="status">Checking your location…</p>}
          {s.kind === "fail" && <p className="state" role="alert">{s.msg}</p>}
        </>
      )}
    </div>
  );
}
