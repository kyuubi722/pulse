// OWNER: dev4. Demand counters: people going, followers notified, ticket-link clicks, current level and source.
import Link from "next/link";
import { notFound } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { now } from "@/lib/time";
import { getVenueDashboard } from "@/server/events";
import { DuplicateEventButton } from "@/components/org/DuplicateEventButton";
import { OrgDashboardRealtime } from "@/components/org/OrgDashboardRealtime";
import { eventDayLabel, eventStatusTag, formatCount, needsVenueSays } from "@/components/org/orgView";
import { Icon } from "@/components/ui/Icon";
import { LevelLine } from "@/components/ui/Level";
import { ScreenTitle, SectionHeader, Tag } from "@/components/ui/parts";
import "@/components/org/org.css";

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Bucharest",
  });

export default async function Page({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const d = await getVenueDashboard(venueId);
  if (!d) notFound();

  const nowMs = now().getTime();
  const liveSet = d.sets.find((s) => s.status === "live");
  const nextSet = d.sets.find((s) => s.status === "scheduled");
  const sub = d.event
    ? `${d.event.title} · ${eventDayLabel(d.event, nowMs)} · ${d.event.status}`
    : "No active event";

  return (
    <section className="org">
      <OrgDashboardRealtime />

      <ScreenTitle title={d.venue.name} sub={DEMO_MODE ? `${sub} · demo data` : sub} />

      <div className="org-stats">
        <div className="org-stat">
          <span className="org-stat__val">{formatCount(d.goingCount)}</span>
          <span className="org-stat__label">People going</span>
        </div>
        <div className="org-stat">
          <span className="org-stat__val">{formatCount(d.followersToNotify)}</span>
          <span className="org-stat__label">Followers to notify</span>
        </div>
        <div className="org-stat">
          <span className="org-stat__val">{formatCount(d.ticketClicks)}</span>
          <span className="org-stat__label">Ticket-link clicks</span>
        </div>
      </div>

      <div className="org-levelrow">
        <span className="org-levelrow__k">Level now</span>
        <span className="org-levelrow__v">
          <LevelLine level={d.level} source={d.source} lowConfidence={d.lowConfidence} className="org-levelline" />
          {d.lowConfidence && <span className="org-disagree">Sources disagree</span>}
        </span>
      </div>

      {needsVenueSays(d.event, d.source) && (
        <div className="ui-notice org-notice">
          <Icon name="warning" size={20} />
          <span>
            <strong>No Venue says level yet.</strong> Set it from Live so fans see it.
          </span>
        </div>
      )}

      <div className="org-section org-section--dash">
        <SectionHeader
          title="On stage"
          action={
            <Link href={`/org/${venueId}/live`} className="ui-section__action">
              Go to Live
              <Icon name="chevronRight" size={16} />
            </Link>
          }
        />
      </div>
      {liveSet || nextSet ? (
        <ul className="org-list">
          {liveSet && (
            <li className="org-person">
              <span aria-hidden="true" className="org-avatar">
                {liveSet.artistName.trim().charAt(0) || "?"}
              </span>
              <span className="org-person__main">
                <span className="org-person__name">{liveSet.artistName}</span>
                <span className="org-person__meta">until {hhmm(liveSet.endsAt)}</span>
              </span>
            </li>
          )}
          {nextSet && (
            <li className="org-person">
              <span aria-hidden="true" className="org-avatar org-avatar--dim">
                {nextSet.artistName.trim().charAt(0) || "?"}
              </span>
              <span className="org-person__main">
                <span className="org-person__name">
                  <span className="org-muted-500">Next:</span> {nextSet.artistName}
                </span>
                <span className="org-person__meta">{hhmm(nextSet.startsAt)}</span>
              </span>
            </li>
          )}
        </ul>
      ) : (
        <p className="org-hint">No set on stage yet.</p>
      )}

      <div className="org-section org-section--dash">
        <SectionHeader
          title="Events"
          action={
            <Link href={`/org/${venueId}/events`} className="ui-section__action">
              <Icon name="plus" size={16} />
              Create new event
            </Link>
          }
        />
      </div>
      {d.events.length === 0 ? (
        <div className="org-empty">
          <span className="org-empty__title">No events yet for {d.venue.name}</span>
          <span className="org-hint">Create an event to publish lineups and go live on the map.</span>
          <Link href={`/org/${venueId}/events`} className="pulse-btn pulse-btn--primary pulse-btn--lg pulse-btn--block">
            Create first event
          </Link>
        </div>
      ) : (
        <ul className="org-list">
          {d.events.map((ev) => {
            const tag = eventStatusTag(ev.status);
            return (
              <li key={ev.id} className="org-ev">
                <Link
                  href={`/org/${venueId}/events?eventId=${encodeURIComponent(ev.id)}`}
                  className="org-ev__main"
                  aria-label={`${ev.title}, ${eventDayLabel(ev, nowMs)} ${hhmm(ev.startsAt)}, ${tag.label}. Edit`}
                >
                  <span aria-hidden="true" className="org-avatar">
                    <Icon name="calendar" size={19} />
                  </span>
                  <span className="org-person__main">
                    <span className="org-person__name">{ev.title}</span>
                    <span className="org-person__meta">
                      {eventDayLabel(ev, nowMs)} · {hhmm(ev.startsAt)}
                    </span>
                  </span>
                  <Tag tone={tag.tone}>{tag.label}</Tag>
                  <span className="ui-row__chev">
                    <Icon name="chevronRight" size={18} />
                  </span>
                </Link>
                <div className="org-ev__actions">
                  <DuplicateEventButton venueId={venueId} eventId={ev.id} />
                  <Link href={`/event/${ev.id}`} className="pulse-btn pulse-btn--ghost pulse-btn--sm">
                    View
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
