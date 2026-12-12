"use client";
import { Icon } from "@/components/ui";

// Logs the click first (keepalive so it survives the navigation), then the link opens as normal.
export function TicketLink({ eventId, href, label }: { eventId: string; href: string; label: string }) {
  return (
    <a className="pulse-btn pulse-btn--lg pulse-btn--secondary" href={href} target="_blank" rel="noopener noreferrer"
      onClick={() => { void fetch("/api/ticket-click", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ eventId }) }); }}>
      <Icon name="ticket" size={20} />
      {label}
    </a>
  );
}
