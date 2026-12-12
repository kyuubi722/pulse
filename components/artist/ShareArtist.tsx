"use client";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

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
    <button type="button" className="pulse-btn pulse-btn--secondary pulse-btn--md artist__btn" onClick={share}>
      <Icon name={copied ? "check" : "share"} size={18} strokeWidth={2} />
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
