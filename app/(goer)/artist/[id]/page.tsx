// OWNER: dev3. Artist page: tonight's gigs, Follow. Ported from assets/design/ArtistPublic.dc.html.
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { getArtist, getArtistGigs, isFollowing, type ArtistGigs } from "@/server/follows";
import { FollowButton } from "@/components/artist/FollowButton";
import { ShareArtist } from "@/components/artist/ShareArtist";
import { hhmm, levelLabel, longestWord, shortDate, sourceLabel, tagLine } from "@/components/artist/labels";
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
  const tags = tagLine(artist.tags);

  return (
    <section className="artist">
      <Link href="/map" aria-label="Back to map" className="artist__back">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
      </Link>
      <h1 className="artist__name" style={{ "--name-chars": longestWord(artist.name) } as React.CSSProperties}>{artist.name}</h1>
      {tags && <span className="artist__tags">{tags}</span>}
      <FollowButton artistId={artist.id} artistName={artist.name} initialFollowing={following} />

      {!gigs && <p className="artist__state" role="alert">Could not load gigs right now. Try again in a moment.</p>}
      {gigs && (
        <>
          <div className="artist__section">
            <h2 className="artist__h">Tonight</h2>
            {gigs.tonight.length === 0 && <p className="artist__state">Not playing tonight.</p>}
            {gigs.tonight.map((g) => (
              <Link key={g.set.id} href={`/event/${g.eventId}`} className="artist__gig">
                <span className="artist__gig-main">
                  <span className="artist__venue">{g.venueName}</span>
                  <span className="artist__time">
                    {hhmm(g.set.startsAt)}–{hhmm(g.set.endsAt)}
                    {g.set.status === "live" && <span className="artist__live">On now</span>}
                  </span>
                </span>
                <span className={`artist__level ${g.level ? `artist__level--${g.level}` : "artist__level--none"}`}>
                  {g.level ? levelLabel[g.level] : "Not enough data yet"}
                  {g.source && <span className="artist__src">{sourceLabel(g.source)}</span>}
                </span>
              </Link>
            ))}
          </div>
          <div className="artist__section">
            <h2 className="artist__h">Upcoming</h2>
            {gigs.upcoming.length === 0 && <p className="artist__state">No upcoming gigs listed yet.</p>}
            {gigs.upcoming.map((g) => (
              <Link key={g.set.id} href={`/event/${g.eventId}`} className="artist__upcoming">
                <span className="artist__date">{shortDate(g.set.startsAt)}</span>
                <span className="artist__upvenue">{g.venueName}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <div className="artist__share"><ShareArtist name={artist.name} /></div>
    </section>
  );
}
