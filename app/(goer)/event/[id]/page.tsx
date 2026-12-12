import { notFound } from "next/navigation";
import { getEventPage } from "@/server/venues";
import { levelLabel, sourceLabel } from "@/components/map/labels";
import "@/components/map/map.css";
import { ReportCrowd } from "./ReportCrowd";
import { now } from "@/lib/time";
import { GoingButton } from "./GoingButton";
import { ShareButton } from "./ShareButton";
import { TicketLink } from "./TicketLink";

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getEventPage(id);
  if (!d) notFound();
  const { event: e } = d;
  const nowMs = now().getTime();
  const live = Date.parse(e.startsAt) <= nowMs && nowMs <= Date.parse(e.endsAt);
  const upNext = d.sets.find((s) => s.status === "scheduled");

  return (
    <section className="pulse">
      <h1 className="pulse__title">{e.title}</h1>
      <span className="pulse__sub">{d.venueName} · {hhmm(e.startsAt)} to {hhmm(e.endsAt)}</span>

      <p className={`event__level ${d.level ? `level--${d.level}` : "level--none"}`}>
        {d.level ? levelLabel[d.level] : "Not enough data yet"}
        {d.source && <span className="card__src"> · {sourceLabel(d.source)}</span>}
      </p>
      {d.lowConfidence && <p className="state">Sources disagree, so treat this level with care.</p>}
      <GoingButton eventId={e.id} initialCount={d.goingCount} />

      {(d.nowPlaying || upNext) && (
        <p className="card__line">
          {d.nowPlaying && <span className="badge badge--live">Now playing: {d.nowPlaying}</span>}
          {upNext && <span className="badge">Up next: {upNext.artistName} {hhmm(upNext.startsAt)}</span>}
        </p>
      )}

      {live && <ReportCrowd venueId={d.venueId} />}

      <h2 className="event__h">Lineup</h2>
      {d.sets.length === 0 && <p className="state">Lineup not posted yet.</p>}
      <ul className="event__list">
        {d.sets.map((s) => (
          <li key={s.id} className="event__row">
            <span>{s.artistName}</span>
            <span className="card__src">{hhmm(s.startsAt)} to {hhmm(s.endsAt)}{s.status === "live" ? " · on now" : ""}</span>
          </li>
        ))}
      </ul>

      <h2 className="event__h">Tickets</h2>
      <ul className="event__list">
        <li className="event__row"><span>Entry</span><span>{e.entry === "free" ? "Free" : "Ticketed"}</span></li>
        {e.minAge ? <li className="event__row"><span>Minimum age</span><span>{e.minAge}+ (information only)</span></li> : null}
      </ul>
      {e.description && <p className="card__line">{e.description}</p>}

      <div className="event__actions">
        {e.ticketUrl && <TicketLink eventId={e.id} href={e.ticketUrl} label={e.entry === "ticketed" ? "Buy tickets" : "Official page"} />}
        <ShareButton title={e.title} />
        {d.googleMapsUrl && <a className="btn btn--ghost" href={d.googleMapsUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
      </div>
    </section>
  );
}
