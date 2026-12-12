"use client";
import { useState } from "react";

export function ShareArtist({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: name, url }); } catch {}
      return;
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch {}
  }
  return (
    <button type="button" className="artist__btn artist__btn--ghost" onClick={share}>
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
