// OWNER: dev3. Notifications list from /api/notifications, live via Realtime. Ported from assets/design/ArtistInbox.dc.html.
import { getUserId } from "@/lib/auth";
import { now } from "@/lib/time";
import { InboxList } from "@/components/artist/InboxList";
import "@/components/artist/artist.css";

export default async function Page() {
  const userId = await getUserId();
  return (
    <section className="inbox">
      <h1 className="inbox__title">Inbox</h1>
      <InboxList userId={userId} nowMs={now().getTime()} />
    </section>
  );
}
