// OWNER: dev3. Artist page: tonight's gigs, Follow. Ported from assets/design/Artist.dc.html.
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { getArtist, getArtistGigs, isFollowing, type ArtistGigs } from "@/server/follows";
import { Icon } from "@/components/ui/Icon";
import { LevelLine } from "@/components/ui/Level";
import { RowChevron, SectionHeader } from "@/components/ui/parts";
import { artistPhoto } from "@/components/ui/photos";
import { FollowButton } from "@/components/artist/FollowButton";
import { ShareArtist } from "@/components/artist/ShareArtist";
import { genreLine, hhmm, shortDate, titleAtVenue } from "@/components/artist/labels";
import "@/components/artist/artist.css";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artist = await getArtist(id).catch(() => undefined);
  if (artist === undefined) return <section className="artist"><p className="artist__state" role="alert">Could not load this artist right now. Try again in a moment.</p></section>;
  if (!artist) notFound();
  const userId = await getUserId();
  const [following, gigs] = await Promise.all([
    isFollowing(userId, artist.id).catch(() => false),
    getArtistGigs(artist.id).catch((): ArtistGigs | null => null),
  ]);
  const genres = genreLine(artist.tags);

  return (
    <section className="artist">
      <div className="artist__photo">
        {(artist.photoUrl ?? artistPhoto(artist.id)) && <img src={artist.photoUrl ?? artistPhoto(artist.id)} alt="" className="artist__img" />}
        <Link href="/map" aria-label="Back to map" className="artist__back press">
          <Icon name="back" size={20} />
        </Link>
      </div>
      <div className="artist__sheet">
        <h1 className="artist__name">{artist.name}</h1>
        {genres && <p className="artist__tags">{genres}</p>}
        <div className="artist__actions">
          <FollowButton artistId={artist.id} artistName={artist.name} initialFollowing={following} />
          <ShareArtist name={artist.name} />
        </div>

        {!gigs && <p className="artist__state" role="alert">Could not load gigs right now. Try again in a moment.</p>}
        {gigs && (
          <>
            <div className="artist__section">
              <SectionHeader title="Tonight" />
              {gigs.tonight.length === 0 && <p className="artist__state">Not playing tonight.</p>}
              <div className="artist__cards">
                {gigs.tonight.map((g) => (
                  <Link key={g.set.id} href={`/event/${g.eventId}`} className="artist__gig press">
                    <span className="artist__gig-main">
                      <span className="artist__venue">{g.venueName} · {titleAtVenue(g.eventTitle, g.venueName)}</span>
                      <span className="artist__time">
                        {hhmm(g.set.startsAt)}–{hhmm(g.set.endsAt)}
                        {g.set.status === "live" && <> · <span className="artist__live">On stage now</span></>}
                      </span>
                      <LevelLine level={g.level} source={g.source} />
                    </span>
                    <RowChevron />
                  </Link>
                ))}
              </div>
            </div>
            <div className="artist__section artist__section--up">
              <SectionHeader title="Upcoming" />
              {gigs.upcoming.length === 0 && <p className="artist__state">No upcoming gigs listed yet.</p>}
              {gigs.upcoming.map((g) => (
                <Link key={g.set.id} href={`/event/${g.eventId}`} className="artist__upcoming">
                  <span className="artist__date num">{shortDate(g.set.startsAt)}</span>
                  <span className="artist__up-main">
                    <span className="artist__upvenue">{g.venueName}</span>
                    <span className="artist__upevent">{titleAtVenue(g.eventTitle, g.venueName)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
