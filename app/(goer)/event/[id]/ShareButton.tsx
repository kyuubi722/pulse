"use client";
import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled: fall through to copy */ } }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }
  return <button type="button" className="btn btn--ghost" onClick={share}>{copied ? "Link copied" : "Share link"}</button>;
}
