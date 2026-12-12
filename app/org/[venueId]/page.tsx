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
          {d.event?.title ?? "No active event"} · {d.venue.name}
          {DEMO_MODE ? " · Demo data" : ""}
        </span>
      </header>

      <div className="org__stage-card">
        <h2 className="org__lineup-head">On stage now</h2>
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

      <dl className="org__stats">
        <div className="org__stat">
          <dt>Level now</dt>
          <dd>
            <span className={`org__stat-level org__level--${d.level ?? "none"}`}>{d.level ? LEVEL_TEXT[d.level] : "Not enough data"}</span>
            <span className="org__stat-src">{sourceText(d.source)}{d.lowConfidence ? " · sources disagree" : ""}</span>
          </dd>
        </div>
        <div className="org__stat">
          <dt>People going</dt>
          <dd className="org__stat-num">{d.goingCount}</dd>
        </div>
        <div className="org__stat">
          <dt>Followers to notify</dt>
          <dd className="org__stat-num">{d.followersToNotify}</dd>
        </div>
        <div className="org__stat">
          <dt>Ticket-link clicks</dt>
          <dd className="org__stat-num">{d.ticketClicks}</dd>
        </div>
      </dl>

      <div className="org__lineup">
        <h2 className="org__lineup-head">
          Events <span className="org__count">{d.events.length}</span>
        </h2>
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
