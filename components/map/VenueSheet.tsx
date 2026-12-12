import Link from "next/link";
import type { EventListItem, MapVenue } from "@/lib/types";
import { Icon, type IconName } from "@/components/ui/Icon";
import { LevelLine } from "@/components/ui/Level";
import { venuePhoto } from "@/components/ui/photos";
import { eventMeta } from "./labels";
import { isHappeningNow } from "./mapData";

function Row({ icon, title, meta }: { icon: IconName; title: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <div className="vsheet__row">
      <span className="vsheet__ico" aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <span className="ui-row__main">
        <span className="vsheet__title">{title}</span>
        {meta ? <span className="vsheet__meta">{meta}</span> : null}
      </span>
    </div>
  );
}

// Venue sheet from assets/design/MapVenue.dc.html.
export function VenueSheet({ v, item, close, onPick }: { v: MapVenue; item?: EventListItem; close: MapVenue[]; onPick: (id: string) => void }) {
  return (
    <section className="mapview__card vsheet" role="dialog" aria-label={v.name}>
      <div className="mapview__handle" aria-hidden="true" />
      {venuePhoto(v.venueId) && <img src={venuePhoto(v.venueId)} alt="" className="vsheet__photo" />}
      {isHappeningNow(v) && <span className="vsheet__live ui-live">Live now</span>}
      <h2 className="vsheet__name">{v.name}</h2>
      <LevelLine level={v.level} source={v.source} lowConfidence={v.lowConfidence} className="vsheet__level" />
      {v.lowConfidence && <p className="vsheet__note">Sources disagree, so treat this level with care.</p>}
      {!item && <p className="vsheet__note">{v.goingCount} going</p>}
      {(item || v.nowPlaying || v.upNext) && (
        <div className="vsheet__rows">
          {item && <Row icon="ticket" title={item.event.title} meta={eventMeta(item.event, v.goingCount)} />}
          {v.nowPlaying ? (
            <Row icon="music" title={<><span className="vsheet__on">On now</span> {v.nowPlaying}</>} meta={v.upNext ? `next ${v.upNext}` : undefined} />
          ) : v.upNext ? (
            <Row icon="music" title={<><span className="vsheet__next">Up next</span> {v.upNext}</>} />
          ) : null}
        </div>
      )}
      {close.length > 0 && (
        <div className="vsheet__close">
          <span className="vsheet__closeh" id="vsheet-close">Also close by</span>
          <div className="ui-chips vsheet__chips" role="group" aria-labelledby="vsheet-close">
            {close.map((o) => (
              <button key={o.venueId} type="button" className="ui-chip" onClick={() => onPick(o.venueId)}>
                {o.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="vsheet__actions">
        {item && <Link className="pulse-btn pulse-btn--primary pulse-btn--lg" href={`/event/${item.event.id}`}>Open event</Link>}
        <Link className="pulse-btn pulse-btn--secondary pulse-btn--lg" href={`/venue/${v.venueId}`}>Venue page</Link>
      </div>
    </section>
  );
}
