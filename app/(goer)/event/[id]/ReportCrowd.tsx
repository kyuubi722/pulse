"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import type { CrowdLevel } from "@/lib/types";
import { reportMessage } from "@/components/map/labels";
import { Icon, LEVEL_LABEL, LevelBars, type IconName } from "@/components/ui";

const LEVELS: CrowdLevel[] = ["quiet", "busy", "packed"];
type Fail = { title: string; msg: string; icon: IconName; tone?: "info"; retry: boolean; dismiss?: string };
type State = { kind: "idle" } | { kind: "choose" } | { kind: "sending"; level: CrowdLevel } | { kind: "done"; level: CrowdLevel } | ({ kind: "fail"; level: CrowdLevel } & Fail);

const LOCATION_NOTE = "We use your location once to check you're within about 150 m, and never store it.";

// Result sheets from assets/design (ReportSent, ReportTooSoon, ReportTooFar, ReportNoEvent); the body text stays reportMessage().
function failFor(reason: string | undefined): Fail {
  switch (reason) {
    case "outside_venue": return { title: "Not at the venue yet", msg: reportMessage(reason), icon: "pin", tone: "info", retry: true };
    case "too_soon": return { title: "Already reported", msg: reportMessage(reason), icon: "clock", retry: false };
    case "no_event": return { title: "Nothing on right now", msg: reportMessage(reason), icon: "tonight", retry: false };
    default: return { title: "That didn't go through", msg: reportMessage(undefined), icon: "warning", retry: true };
  }
}

export function ReportCrowd({ venueId, venueName, eventTitle }: { venueId: string; venueName: string; eventTitle: string }) {
  const [s, setS] = useState<State>({ kind: "idle" });
  const fail = (level: CrowdLevel, f: Fail) => setS({ kind: "fail", level, ...f });

  function send(level: CrowdLevel) {
    if (!navigator.geolocation) { fail(level, { title: "Location isn't available", msg: "This browser can't share a location, so it can't send a report.", icon: "locationOff", retry: true }); return; }
    setS({ kind: "sending", level });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        // The coordinates go to /api/reports only, for the distance check; nothing is stored.
        try {
          const r = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ venueId, level, lat: pos.coords.latitude, lng: pos.coords.longitude }) });
          const d = await r.json();
          if (d.ok) setS({ kind: "done", level }); else fail(level, failFor(d.reason));
        } catch { fail(level, failFor(undefined)); }
      },
      (err) => err.code === 1
        ? fail(level, { title: "Location is off", msg: `Pulse needs your location to confirm you're at the venue. ${LOCATION_NOTE} Allow location for this site in your browser settings, then try again.`, icon: "locationOff", retry: true, dismiss: "Not now" })
        : fail(level, { title: "Couldn't get your location", msg: "Couldn't get your location. Try again.", icon: "locationOff", retry: true }),
      { maximumAge: 0, timeout: 10_000 },
    );
  }

  const close = () => setS({ kind: "idle" });
  const open = s.kind !== "idle";
  const sending = s.kind === "sending";

  return (
    <>
      <button type="button" className="pulse-btn pulse-btn--md pulse-btn--secondary" aria-haspopup="dialog" onClick={() => setS({ kind: "choose" })}>
        <Icon name="flag" size={20} />Report crowd
      </button>

      {open && createPortal(
        <>
          <div className="rscrim" aria-hidden="true" onClick={close} />
          <section className="rsheet" role="dialog" aria-modal="true" aria-labelledby="rc-t" aria-describedby="rc-d">
            <div className="rsheet__handle" aria-hidden="true" />
            <div className="rsheet__event">
              <span className="rsheet__slot" aria-hidden="true" />
              <span className="rsheet__what">
                <span className="rsheet__title">{eventTitle}</span>
                <span className="rsheet__venue">{venueName}</span>
              </span>
              <button type="button" className="rsheet__close" aria-label="Close" onClick={close}><span><Icon name="close" size={20} /></span></button>
            </div>

            {s.kind === "choose" || s.kind === "sending" ? (
              <>
                <h1 id="rc-t" className="rsheet__h">How busy is {venueName} right now?</h1>
                <p id="rc-d" className="rsheet__p">Your report counts once 3 people have reported. You can report once every 30 minutes.</p>
                <div className="rsheet__levels" role="group" aria-label="Crowd level">
                  {LEVELS.map((l) => (
                    <button key={l} type="button" className="rlevel press" disabled={sending} aria-busy={sending && s.level === l} onClick={() => send(l)}>
                      <LevelBars level={l} size="md" />
                      <span className="rlevel__label">{LEVEL_LABEL[l]}</span>
                      <span className="rlevel__chev"><Icon name="chevronRight" size={18} /></span>
                    </button>
                  ))}
                </div>
                <p className="rsheet__note" role="status">
                  <span className="rsheet__noteicon"><Icon name="pin" size={16} /></span>
                  {sending ? "Checking your location…" : LOCATION_NOTE}
                </p>
                <div className="rsheet__btns rsheet__btns--cancel">
                  <button type="button" className="pulse-btn pulse-btn--lg rbtn-outline" onClick={close}>Cancel</button>
                </div>
              </>
            ) : s.kind === "done" ? (
              <>
                <span className="rsheet__icon rsheet__icon--ok" aria-hidden="true"><Icon name="check" size={24} /></span>
                <h1 id="rc-t" className="rsheet__h">Thanks, report sent</h1>
                <p id="rc-d" className="rsheet__p" role="status">
                  You said <span className={`rsheet__lv lv-${s.level}`}>{LEVEL_LABEL[s.level]}</span>. It counts once 3 people have reported, then the venue shows Guests say.
                </p>
                <div className="rsheet__btns">
                  <button type="button" className="pulse-btn pulse-btn--lg pulse-btn--primary" autoFocus onClick={close}>Done</button>
                </div>
              </>
            ) : (
              <>
                <span className={s.tone === "info" ? "rsheet__icon rsheet__icon--info" : "rsheet__icon"} aria-hidden="true"><Icon name={s.icon} size={24} /></span>
                <h1 id="rc-t" className="rsheet__h">{s.title}</h1>
                <p id="rc-d" className="rsheet__p" role="alert">{s.msg}</p>
                <div className="rsheet__btns">
                  {s.retry && <button type="button" className="pulse-btn pulse-btn--lg pulse-btn--primary" autoFocus onClick={() => send(s.level)}>Try again</button>}
                  <button type="button" className={`pulse-btn pulse-btn--lg ${s.retry ? "pulse-btn--secondary" : "pulse-btn--primary"}`} autoFocus={!s.retry} onClick={close}>
                    {s.retry ? s.dismiss ?? "Close" : "OK"}
                  </button>
                </div>
              </>
            )}
          </section>
        </>,
        document.body,
      )}
    </>
  );
}
