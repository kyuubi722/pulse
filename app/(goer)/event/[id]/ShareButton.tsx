"use client";
import { useState } from "react";
import { Icon } from "@/components/ui";

export function ShareButton({ title }: { title: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  async function share() {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled: fall through to copy */ } }
    try { await navigator.clipboard.writeText(url); setMsg("Link copied"); }
    catch { setMsg("Couldn't copy. Copy the address from your browser bar."); } // clipboard is blocked on some browsers and non-https pages
  }
  return (
    <span className="pshare">
      <button type="button" className="pmap__btn press" aria-label={`Share ${title}`} onClick={share}><Icon name="share" size={20} /></button>
      <span className="pshare__msg" aria-live="polite" data-show={msg ? "true" : undefined}>{msg}</span>
    </span>
  );
}
