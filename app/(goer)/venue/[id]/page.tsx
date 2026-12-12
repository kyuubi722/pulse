import Link from "next/link";
import { notFound } from "next/navigation";
import { getVenuePage, getVenueWeek } from "@/server/venues";
import { sourceLabel } from "@/components/map/labels";
import { now } from "@/lib/time";
import "../../goer.css";
import { Chevron, LevelRow, MapStrip, hhmm, startsIn } from "../../tonight/goer-ui";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Bucharest" });

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [v, week] = await Promise.all([getVenuePage(id), getVenueWeek(id)]);
  if (!v) notFound();
  const nowMs = now().getTime();
  const onStage = v.sets.find((s) => s.status === "live");
  const next = v.sets.find((s) => s.status === "scheduled");

  return (
    <div className="goer">
      <MapStrip pin={{ name: v.name, level: v.level }} />
      <section className="gsheet">
        <div className="gsheet__handle" aria-hidden="true" />
        <h1 className="gh1 gh1--upper">{v.name}</h1>
        <LevelRow level={v.level} source={sourceLabel(v.source)} />
        {v.lowConfidence && <p className="gstate">Sources disagree, so treat this level with care.</p>}

        {(v.nowPlaying || v.upNext) && (
          <div className="vblock">
            {v.nowPlaying && (
              <div className="vrow">
                <span className="vrow__time">{onStage ? hhmm(onStage.startsAt) : ""}</span>
                <span className="vrow__name">{v.nowPlaying}</span>
                <span className="vrow__meta">Now playing{onStage && <><br />until {hhmm(onStage.endsAt)}</>}</span>
              </div>
            )}
            {v.upNext && (
              <div className="vrow">
                <span className="vrow__time">{next ? hhmm(next.startsAt) : ""}</span>
                <span className="vrow__name">{v.upNext}</span>
                <span className="vrow__meta">Up next{next && <><br />{startsIn(next.startsAt, nowMs)}</>}</span>
              </div>
            )}
          </div>
        )}

        {v.event && (
          <div className="vblock">
            <h2 className="vh2">Lineup tonight</h2>
            {v.sets.length === 0 && <div className="vempty">Lineup not posted yet</div>}
            {v.sets.map((s) => (
              <Link key={s.id} href={`/artist/${s.artistId}`} className="vrow vrow--list">
                <span className="vrow__time">{hhmm(s.startsAt)}–{hhmm(s.endsAt)}</span>
                <span className="vrow__name">{s.artistName}</span>
                <Chevron />
              </Link>
            ))}
          </div>
        )}

        <div className="vblock">
          <h2 className="vh2">This week</h2>
          {week.length === 0 && <div className="vempty">No events posted for this week</div>}
          {week.map((i) => (
            <Link key={i.event.id} href={`/event/${i.event.id}`} className="vrow vrow--list">
              <span className="vrow__time">{day(i.event.startsAt)}<br />{hhmm(i.event.startsAt)}</span>
              <span className="vrow__name">{i.headliners.join(", ") || i.event.title}</span>
              <span className="vrow__meta">{i.event.entry === "free" ? "Free" : "Ticketed"}{i.event.minAge ? <><br />{i.event.minAge}+</> : null}</span>
              <Chevron />
            </Link>
          ))}
        </div>

        <div className="gbtns">
          {v.googleMapsUrl && <a className="gbtn" href={v.googleMapsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>}
          <Link className="gbtn gbtn--ghost" href="/map">Back to map</Link>
        </div>
      </section>
    </div>
  );
}
