import Link from "next/link";
import { notFound } from "next/navigation";
import { getVenuePage, getVenueWeek } from "@/server/venues";
import { now } from "@/lib/time";
import { Icon, Tag, venuePhoto } from "@/components/ui";
import "../../goer.css";
import { LineupRow, PlaceLevel, PlaceMap, PlaceSection } from "../../tonight/goer-ui";
import { dayLabel, shortTitle, whenLabel } from "../../tonight/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [v, week] = await Promise.all([getVenuePage(id), getVenueWeek(id)]);
  if (!v) notFound();
  const nowMs = now().getTime();
  const when = v.event ? whenLabel(v.event.startsAt, nowMs) : null;

  return (
    <div className="place">
      <PlaceMap photo={venuePhoto(id)} name={v.name} level={v.level} lowConfidence={v.lowConfidence} />
      <div className="psheet">
        <div className="psheet__head">
          <h1 className="ui-title">{v.name}</h1>
        </div>
        <p className="psheet__sub">Bucharest</p>
        <PlaceLevel level={v.level} source={v.source} lowConfidence={v.lowConfidence}
          noDataNote={`No venue status, guest reports or going taps yet.${v.event ? ` Be the first: open ${when === "Tonight" ? "tonight's" : "the next"} event and tap I'm going.` : ""}`} />

        {v.googleMapsUrl && (
          <div className="pactions">
            <a className="pulse-btn pulse-btn--md pulse-btn--secondary" href={v.googleMapsUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="directions" size={20} />Get directions
            </a>
          </div>
        )}

        {v.event && (
          <PlaceSection id="venue-lineup-h" title={`${when} · ${shortTitle(v.event.title, v.name)}`}>
            {v.sets.length === 0 ? <p className="pempty">Lineup not posted yet.</p> : v.sets.map((s) => <LineupRow key={s.id} set={s} />)}
          </PlaceSection>
        )}

        <PlaceSection id="venue-week-h" title="This week">
          {week.map((i) => (
            <Link key={i.event.id} href={`/event/${i.event.id}`} className="lrow">
              <span className="lrow__time">{dayLabel(i.event.startsAt)}</span>
              <span className="lrow__name">{shortTitle(i.event.title, i.venueName)}</span>
              {whenLabel(i.event.startsAt, nowMs) === "Tonight" ? <Tag>Tonight</Tag> : <span className="lrow__chev"><Icon name="chevronRight" size={18} /></span>}
            </Link>
          ))}
          {week.length <= 1 && <p className="pempty pempty--after">{week.length === 0 ? "No events posted for this week." : "Nothing else this week yet."}</p>}
        </PlaceSection>
      </div>

      {v.event && (
        <div className="pbar">
          <Link className="pulse-btn pulse-btn--lg pulse-btn--primary" href={`/event/${v.event.id}`}>
            {when === "Tonight" ? "Open tonight's event" : "Open the next event"}
          </Link>
        </div>
      )}
    </div>
  );
}
