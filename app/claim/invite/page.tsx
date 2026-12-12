// OWNER: dev5.
import Link from "next/link";
import { getUserId } from "@/lib/auth";
import { Icon, ScreenTitle } from "@/components/ui";
import { acceptManagerInvite } from "@/server/claims";
import "../claim.css";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const userId = await getUserId();
  const result = token ? await acceptManagerInvite(userId, token) : { ok: false, reason: "missing_token" };

  return (
    <div className="claim claim-done">
      <ScreenTitle title="Manager invite" />
      {result.ok && result.venueId ? (
        <>
          <p className="claim-result__sub">
            You now have manager access to venue <strong>{result.venueId}</strong>.
          </p>
          <div className="claim-bar">
            <Link href={`/org/${result.venueId}`} className="pulse-btn pulse-btn--primary pulse-btn--lg">
              Open organizer area
            </Link>
          </div>
        </>
      ) : (
        <div className="ui-notice claim-invite-error">
          <Icon name="warning" size={20} />
          <span>Invite could not be accepted ({result.reason ?? "invalid"}).</span>
        </div>
      )}
    </div>
  );
}
