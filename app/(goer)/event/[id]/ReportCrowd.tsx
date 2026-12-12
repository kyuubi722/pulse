"use client";
import { useState } from "react";
import type { CrowdLevel } from "@/lib/types";
import { reportMessage } from "@/components/map/labels";

const LEVELS: { id: CrowdLevel; label: string }[] = [{ id: "quiet", label: "Quiet" }, { id: "busy", label: "Busy" }, { id: "packed", label: "Packed" }];
type State = { kind: "idle" } | { kind: "ask"; level: CrowdLevel } | { kind: "sending" } | { kind: "done" } | { kind: "fail"; level: CrowdLevel; title: string; msg: string; retry: boolean };

const NOT_SAVED = " Your location wasn't saved.";

// Dialog titles per refusal; the body text stays reportMessage().
function failTitle(reason: string | undefined, venueName: string): string {
  switch (reason) {
    case "outside_venue": return `You're not at ${venueName} yet`;
    case "too_soon": return "You already reported here";
    case "no_event": return "Nothing on right now";
    default: return "That didn't go through";
  }
}

export function ReportCrowd({ venueId, venueName }: { venueId: string; venueName: string }) {
  const [s, setS] = useState<State>({ kind: "idle" });
  const fail = (level: CrowdLevel, title: string, msg: string, retry = true) => setS({ kind: "fail", level, title, msg, retry });

  function send(level: CrowdLevel) {
    if (!navigator.geolocation) { fail(level, "Location isn't available", "This browser can't share a location, so it can't send a report."); return; }
    setS({ kind: "sending" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        // The coordinates go to /api/reports only, for the distance check; nothing is stored.
        try {
          const r = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueId, level, lat: pos.coords.latitude, lng: pos.coords.longitude }) });
          const d = await r.json();
          if (d.ok) setS({ kind: "done" }); else fail(level, failTitle(d.reason, venueName), reportMessage(d.reason), d.reason !== "too_soon" && d.reason !== "no_event");
        } catch { fail(level, failTitle(undefined, venueName), reportMessage(undefined)); }
      },
      (err) => err.code === 1
        ? fail(level, "Pulse needs your location to check you're here", "Pulse needs your location once to check you're at the venue. Allow it in your browser settings and try again. It isn't saved.")
        : fail(level, "Couldn't get your location", "Couldn't get your location. Try again."),
      { maximumAge: 0, timeout: 10_000 },
    );
  }

  const close = () => setS({ kind: "idle" });

  return (
    <div className="gbtns">
      <h2 className="vh2">How busy is it?</h2>
      <div className="gbtns__row" role="group" aria-label="Report how busy it is">
        {LEVELS.map((l) => <button key={l.id} type="button" className="gbtn gbtn--ghost" disabled={s.kind === "sending"} onClick={() => setS({ kind: "ask", level: l.id })}>{l.label}</button>)}
      </div>
      <span className="gnote" role="status">{s.kind === "sending" ? "Checking your location…" : "Uses your location once. Not stored."}</span>

      {s.kind === "done" && (
        <div className="gtoast" role="status">
          <span className="gtoast__icon"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg></span>
          <span className="gtoast__text">
            <span className="gtoast__h">Thanks, your report is in.</span>
            <span className="gtoast__p">It counts toward {venueName}&apos;s level.</span>
          </span>
        </div>
      )}

      {(s.kind === "ask" || s.kind === "fail") && (
        <>
          <div className="gscrim" aria-hidden="true" onClick={close} />
          <div className="gdialog" role="dialog" aria-modal="true" aria-labelledby="rc-t" aria-describedby="rc-d">
            <div className="gsheet__handle" aria-hidden="true" />
            <div className="gdialog__body">
              {s.kind === "ask" ? (
                <>
                  <h1 id="rc-t" className="gdialog__h">Pulse needs your location to check you&apos;re here</h1>
                  <p id="rc-d" className="gdialog__p">To check you&apos;re at the venue, Pulse uses your location once. It&apos;s not stored.</p>
                  <div className="gdialog__btns">
                    <button type="button" className="gbtn" autoFocus onClick={() => send(s.level)}>Share location and send {s.level}</button>
                    <button type="button" className="gbtn gbtn--ghost" onClick={close}>Not now</button>
                  </div>
                </>
              ) : (
                <>
                  <h1 id="rc-t" className="gdialog__h">{s.title}</h1>
                  <p id="rc-d" className="gdialog__p" role="alert">{s.msg.replace(NOT_SAVED, "")}</p>
                  {s.msg.endsWith(NOT_SAVED) && <p className="gdialog__note">Your location wasn&apos;t saved.</p>}
                  <div className="gdialog__btns">
                    {s.retry && <button type="button" className="gbtn" autoFocus onClick={() => send(s.level)}>Try again</button>}
                    <button type="button" className={s.retry ? "gbtn gbtn--ghost" : "gbtn"} autoFocus={!s.retry} onClick={close}>Close</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
