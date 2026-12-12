import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventPage } from "@/server/venues";
import { now } from "@/lib/time";
import { Icon, venuePhoto } from "@/components/ui";
import "../../goer.css";
import { LineupRow, NowNext, PlaceLevel, PlaceMap, PlaceSection } from "../../tonight/goer-ui";
import { entryLine, hhmm, shortTitle, weekday } from "../../tonight/format";
import { ReportCrowd } from "./ReportCrowd";
import { GoingButton, GoingCount, GoingProvider } from "./GoingButton";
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
  const title = shortTitle(e.title, d.venueName);

  return (
    <GoingProvider eventId={e.id} initialCount={d.goingCount}>
      <div className="place">
        <PlaceMap photo={venuePhoto(d.venueId)} name={d.venueName} level={d.level} lowConfidence={d.lowConfidence} action={<ShareButton title={e.title} />} />
        <div className="psheet">
          <div className="psheet__head">
            <h1 className="ui-title">{title}</h1>
          </div>
          <p className="psheet__sub">
            <Link href={`/venue/${d.venueId}`} className="psheet__venue">{d.venueName}</Link> · {weekday(e.startsAt)} {hhmm(e.startsAt)}–{hhmm(e.endsAt)} · {entryLine(e.entry, e.minAge)}
          </p>
          <PlaceLevel level={d.level} source={d.source} lowConfidence={d.lowConfidence} side={<GoingCount />}
            noDataNote="No venue status, guest reports or going taps yet. Be the first: tap I'm going." />

          <div className="pactions">
            {d.googleMapsUrl && (
              <a className="pulse-btn pulse-btn--md pulse-btn--secondary" href={d.googleMapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="directions" size={20} />Get directions
              </a>
            )}
            {live && <ReportCrowd venueId={d.venueId} venueName={d.venueName} eventTitle={title} />}
          </div>

          <NowNext
            now={d.nowPlaying ? { name: d.nowPlaying, set: onStage } : undefined}
            next={upNext ? { name: upNext.artistName, set: upNext } : undefined}
            nowMs={nowMs}
          />

          <PlaceSection id="lineup-h" title="Lineup">
            {d.sets.length === 0 ? <p className="pempty">Lineup not posted yet.</p> : d.sets.map((s) => <LineupRow key={s.id} set={s} />)}
          </PlaceSection>

          {e.minAge ? <p className="pfine">Minimum age {e.minAge}+ (information only).</p> : null}
          {e.description && <p className="pdesc">{e.description}</p>}
        </div>

        <div className="pbar">
          <GoingButton />
          {e.ticketUrl && <TicketLink eventId={e.id} href={e.ticketUrl} label={e.entry === "ticketed" ? "Buy tickets" : "Official page"} />}
        </div>
      </div>
    </GoingProvider>
  );
}
