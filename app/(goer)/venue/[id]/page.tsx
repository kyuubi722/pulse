import Link from "next/link";
import { notFound } from "next/navigation";
import { getVenuePage, getVenueWeek } from "@/server/venues";
import { levelLabel, sourceLabel } from "@/components/map/labels";
import "@/components/map/map.css";

const tz = "Europe/Bucharest";
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz });

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [v, week] = await Promise.all([getVenuePage(id), getVenueWeek(id)]);
  if (!v) notFound();

  return (
    <section className="pulse">
      <h1 className="pulse__title">{v.name}</h1>
      <p className={`event__level ${v.level ? `level--${v.level}` : "level--none"}`}>
        {v.level ? levelLabel[v.level] : "Not enough data yet"}
        {v.source && <span className="card__src"> · {sourceLabel(v.source)}</span>}
      </p>
      {v.lowConfidence && <p className="state">Sources disagree, so treat this level with care.</p>}
      {(v.nowPlaying || v.upNext) && (
        <p className="card__line">
          {v.nowPlaying && <span className="badge badge--live">Now playing: {v.nowPlaying}</span>}
          {v.upNext && <span className="badge">Up next: {v.upNext}</span>}
        </p>
      )}

      <h2 className="event__h">This week</h2>
      {week.length === 0 && <p className="state">No events posted for this week.</p>}
      <div className="cards">
        {week.map((i) => (
          <Link key={i.event.id} href={`/event/${i.event.id}`} className="card">
            <span className="card__venue">{i.event.title}</span>
            <span className="card__src">{day(i.event.startsAt)} · {hhmm(i.event.startsAt)}</span>
            <span className="card__line">{i.headliners.join(", ") || "Lineup not posted"}</span>
            <span className="card__src">{i.event.entry === "free" ? "Free" : "Ticketed"}{i.event.minAge ? ` · ${i.event.minAge}+` : ""}</span>
          </Link>
        ))}
      </div>

      <div className="event__actions">
        {v.googleMapsUrl && <a className="btn btn--ghost" href={v.googleMapsUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
        <Link className="btn btn--ghost" href="/map">Back to map</Link>
      </div>
    </section>
  );
}
