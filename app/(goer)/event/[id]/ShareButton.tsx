"use client";
import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  async function share() {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled: fall through to copy */ } }
    try { await navigator.clipboard.writeText(url); setMsg("Link copied"); }
    catch { setMsg("Couldn't copy. Copy the address from your browser bar."); } // clipboard is blocked on some browsers and non-https pages
  }
  return <button type="button" className="btn btn--ghost" onClick={share} aria-live="polite">{msg ?? "Share link"}</button>;
}
