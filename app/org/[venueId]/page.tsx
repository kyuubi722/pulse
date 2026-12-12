// OWNER: dev4. Demand counters: people going, followers notified, ticket-link clicks, current level and source.
import Link from "next/link";
import { notFound } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import type { Level, Source } from "@/lib/types";
import { getVenueDashboard } from "@/server/events";
import { DuplicateEventButton } from "@/components/org/DuplicateEventButton";
import { OrgDashboardRealtime } from "@/components/org/OrgDashboardRealtime";
import "@/components/org/org.css";

const LEVEL_TEXT: Record<Level, string> = {
  quiet: "Quiet",
  warming: "Warming",
  busy: "Busy",
  packed: "Packed",
};

function sourceText(source: Source | null): string {
  if (source === "venue") return "Venue says";
  if (source === "guests") return "Guests say";
  if (source === "both") return "Venue says + Guests say";
  if (source === "going") return "People going";
  return "No reports yet";
}

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Bucharest",
  });

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Europe/Bucharest",
  });

export default async function Page({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const d = await getVenueDashboard(venueId);
  if (!d) notFound();

  const liveSet = d.sets.find((s) => s.status === "live");
  const nextSet = d.sets.find((s) => s.status === "scheduled");

  return (
    <section className="org">
      <OrgDashboardRealtime />

      <header className="org__header">
        <div className="org__topbar">
          <Link href="/map" className="org__back" aria-label="Back to map">
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        </div>
        <h1 className="org__title">Dashboard</h1>
        <span className="org__sub">
          {(d.event?.title ?? "no active event").toLowerCase()} · {d.venue.name.toLowerCase()}
          {DEMO_MODE ? " · demo data" : ""}
        </span>
      </header>

      <div>
        <div className="org__grid">
          <div className="org__metric">
            <span className="org__label">people going</span>
            <span className="org__metric-val">{d.goingCount}</span>
          </div>
          <div className="org__metric org__metric--right">
            <span className="org__label">followers to notify</span>
            <span className="org__metric-val">{d.followersToNotify}</span>
          </div>
        </div>
        <div className="org__grid org__grid--bottom">
          <div className="org__metric">
            <span className="org__label">ticket-link clicks</span>
            <span className="org__metric-val">{d.ticketClicks}</span>
          </div>
          <div className="org__metric org__metric--right">
            <span className="org__label">level now</span>
            <span className={`org__metric-level org__level--${d.level ?? "none"}`}>
              {d.level ? LEVEL_TEXT[d.level] : "Not enough data"}
            </span>
            <span className="org__sub">{sourceText(d.source)}</span>
            {d.lowConfidence && <span className="org__sub">Sources disagree</span>}
          </div>
        </div>
      </div>

      <div className="org__stage-card">
        <span className="org__label">on stage now</span>
        {liveSet ? (
          <div className="org__set-head">
            <span className="org__stage-next-name">{liveSet.artistName}</span>
            <span className="org__stage-until">until {hhmm(liveSet.endsAt)}</span>
          </div>
        ) : nextSet ? (
          <div className="org__set-head">
            <span className="org__stage-next-name">Up next: {nextSet.artistName}</span>
            <span className="org__stage-until">{hhmm(nextSet.startsAt)}</span>
          </div>
        ) : (
          <span className="org__sub">No set on stage yet.</span>
        )}

        <Link href={`/org/${venueId}/live`} className="org__cta-link">
          Live stage &amp; venue status
        </Link>
        <Link href={`/org/${venueId}/events`} className="org__link-btn">
          Create new event
        </Link>
      </div>

      <div className="org__lineup">
        <span className="org__lineup-head">
          events · {d.events.length} {d.events.length === 1 ? "event" : "events"}
        </span>
        {d.events.length === 0 && (
          <div className="org__empty">
            <span className="org__switch-title">No events yet for {d.venue.name}</span>
            <span className="org__switch-hint">Create an event to publish lineups and go live on the map.</span>
            <Link href={`/org/${venueId}/events`} className="org__cta-link">
              Create first event
            </Link>
          </div>
        )}
        {d.events.map((ev) => (
          <div key={ev.id} className="org__event-item">
            <div className="org__switch-text">
              <span className="org__switch-title">{ev.title}</span>
              <span className="org__sub">
                {dayLabel(ev.startsAt)} · {hhmm(ev.startsAt)} · {ev.status}
              </span>
            </div>
            <div className="org__event-actions">
              <Link href={`/org/${venueId}/events?eventId=${encodeURIComponent(ev.id)}`} className="org__link-btn">
                Edit
              </Link>
              <DuplicateEventButton venueId={venueId} eventId={ev.id} />
              <Link href={`/event/${ev.id}`} className="org__link-btn">
                View
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
