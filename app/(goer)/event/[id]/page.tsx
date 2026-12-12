import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventPage } from "@/server/venues";
import { sourceLabel } from "@/components/map/labels";
import "../../goer.css";
import { Chevron, LevelRow, MapStrip, hhmm, startsIn } from "../../tonight/goer-ui";
import { ReportCrowd } from "./ReportCrowd";
import { now } from "@/lib/time";
import { GoingButton } from "./GoingButton";
import { ShareButton } from "./ShareButton";
import { TicketLink } from "./TicketLink";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getEventPage(id);
  if (!d) notFound();
  const { event: e } = d;
  const nowMs = now().getTime();
  const live = Date.parse(e.startsAt) <= nowMs && nowMs <= Date.parse(e.endsAt);
  const onStage = d.sets.find((s) => s.status === "live");
  const upNext = d.sets.find((s) => s.status === "scheduled");

  return (
    <div className="goer">
      <MapStrip pin={{ name: d.venueName, level: d.level }} />
      <section className="gsheet">
        <div className="gsheet__handle" aria-hidden="true" />
        <h1 className="gh1 gh1--upper">{e.title}</h1>
        <span className="gsub"><Link href={`/venue/${d.venueId}`}>{d.venueName}</Link> · {hhmm(e.startsAt)} to {hhmm(e.endsAt)}</span>

        <LevelRow level={d.level} source={sourceLabel(d.source)} />
        {d.lowConfidence && <p className="gstate">Sources disagree, so treat this level with care.</p>}

        {(d.nowPlaying || upNext) && (
          <div className="vblock">
            {d.nowPlaying && (
              <div className="vrow">
                <span className="vrow__time">{onStage ? hhmm(onStage.startsAt) : ""}</span>
                <span className="vrow__name">{d.nowPlaying}</span>
                <span className="vrow__meta">Now playing{onStage && <><br />until {hhmm(onStage.endsAt)}</>}</span>
              </div>
            )}
            {upNext && (
              <div className="vrow">
                <span className="vrow__time">{hhmm(upNext.startsAt)}</span>
                <span className="vrow__name">{upNext.artistName}</span>
                <span className="vrow__meta">Up next<br />{startsIn(upNext.startsAt, nowMs)}</span>
              </div>
            )}
          </div>
        )}

        <div className="vblock">
          <h2 className="vh2">Lineup tonight</h2>
          {d.sets.length === 0 && <div className="vempty">Lineup not posted yet</div>}
          {d.sets.map((s) => (
            <Link key={s.id} href={`/artist/${s.artistId}`} className="vrow vrow--list">
              <span className="vrow__time">{hhmm(s.startsAt)}–{hhmm(s.endsAt)}</span>
              <span className="vrow__name">{s.artistName}</span>
              {s.status === "live" && <span className="vrow__meta vrow__meta--live">On now</span>}
              <Chevron />
            </Link>
          ))}
        </div>

        <div className="vblock">
          <h2 className="vh2">Tickets</h2>
          <div className="vrow vrow--list"><span className="vrow__label">Entry</span><span className="vrow__val">{e.entry === "free" ? "Free" : "Ticketed"}</span></div>
          {e.minAge ? <div className="vrow vrow--list"><span className="vrow__label">Minimum age</span><span className="vrow__val">{e.minAge}+ (information only)</span></div> : null}
        </div>
        {e.description && <p className="vdesc">{e.description}</p>}

        <GoingButton eventId={e.id} initialCount={d.goingCount} share={<ShareButton title={e.title} />} />

        {live && <ReportCrowd venueId={d.venueId} venueName={d.venueName} />}

        {(e.ticketUrl || d.googleMapsUrl) && (
          <div className="gbtns">
            {e.ticketUrl && <TicketLink eventId={e.id} href={e.ticketUrl} label={e.entry === "ticketed" ? "Buy tickets" : "Official page"} />}
            {d.googleMapsUrl && <a className="gbtn gbtn--ghost" href={d.googleMapsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>}
          </div>
        )}
      </section>
    </div>
  );
}
