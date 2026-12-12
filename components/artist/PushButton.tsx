"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type State = "checking" | "unsupported" | "ios_home" | "off" | "on" | "denied" | "busy" | "error";

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function postSub(sub: PushSubscription) {
  const r = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
  if (!r.ok) throw new Error();
}

// Turn on alerts: registers /sw.js, asks for permission, subscribes with the VAPID key and stores the subscription.
export function PushButton({ vapidKey }: { vapidKey: string }) {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    (async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState(ios && !standalone ? "ios_home" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        await postSub(sub).catch(() => {});
        return setState("on");
      }
      setState("off");
    })().catch(() => setState("off"));
  }, []);

  async function turnOn() {
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) }));
      await postSub(sub);
      setState("on");
    } catch {
      setState("error");
    }
  }

  async function turnOff() {
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("error");
    }
  }

  if (!vapidKey || state === "checking" || state === "unsupported") return null;
  if (state === "ios_home") return <Panel>On iPhone, add Pulse to your Home Screen (Share, then Add to Home Screen) to get push alerts. Your inbox works either way.</Panel>;
  if (state === "denied") return <Panel>Alerts are blocked for this site. Allow notifications in your browser settings to get push alerts.</Panel>;
  const on = state === "on";
  return (
    <Panel on={on}>
      <span className="inbox__pushhint" role={state === "error" ? "alert" : undefined}>
        {state === "error" ? "Could not turn on alerts. Try again." : on ? "We'll push an alert when an artist you follow is added, about to start, or on stage." : "Get a push alert when an artist you follow is added to a lineup, about to start, or on stage."}
      </span>
      <button type="button" className={on ? "pulse-btn pulse-btn--secondary pulse-btn--md" : "pulse-btn pulse-btn--primary pulse-btn--md"} aria-pressed={on} disabled={state === "busy"} onClick={on ? turnOff : turnOn}>
        {state === "busy" ? "One moment…" : on ? "Alerts are on · Turn off" : "Turn on alerts"}
      </button>
    </Panel>
  );
}

function Panel({ on = false, children }: { on?: boolean; children: React.ReactNode }) {
  return (
    <div className="inbox__push">
      <span className={on ? "inbox__icon inbox__icon--on" : "inbox__icon"} aria-hidden="true"><Icon name="bell" size={19} /></span>
      <div className="inbox__pushmain">{typeof children === "string" ? <p className="inbox__pushhint">{children}</p> : children}</div>
    </div>
  );
}
