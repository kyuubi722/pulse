// OWNER: dev3. My profile: display name, the taste list from the Spotify import (each artist with a Follow button),
// Follow all, and a Connect Spotify button. Nobody is followed until the user taps Follow.
// No design: built from ArtistPublic (header, buttons) and ArtistInbox (list rows).
import { DEMO_MODE } from "@/lib/config";
import { ProfileView } from "@/components/artist/ProfileView";
import "@/components/artist/artist.css";

export default async function Page({ searchParams }: { searchParams: Promise<{ spotify?: string | string[] }> }) {
  const { spotify } = await searchParams;
  return (
    <section className="profile">
      <h1 className="profile__title">Profile</h1>
      <ProfileView demoMode={DEMO_MODE} spotifyParam={typeof spotify === "string" ? spotify : undefined} />
    </section>
  );
}
