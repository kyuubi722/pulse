// OWNER: dev3. Notifications list from /api/notifications, live via Realtime. Ported from assets/design/Inbox.dc.html.
import { getUserId } from "@/lib/auth";
import { now } from "@/lib/time";
import { InboxList } from "@/components/artist/InboxList";
import { PushButton } from "@/components/artist/PushButton";
import "@/components/artist/artist.css";

export default async function Page() {
  const userId = await getUserId();
  return (
    <section className="inbox">
      <div className="inbox__titlebar">
        <h1 className="ui-title">Inbox</h1>
        <span className="ui-live inbox__live">Live</span>
      </div>
      <InboxList userId={userId} nowMs={now().getTime()} />
      <PushButton vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
    </section>
  );
}
