// OWNER: dev5. Review queue for the Pulse team: evidence link, contact details, Approve or Reject with a note. Reviewers only (isAdmin).
import { getUserId, isAdmin } from "@/lib/auth";
import { now } from "@/lib/time";
import { ScreenTitle } from "@/components/ui";
import { fxVenues } from "@/server/_fixtures";
import { listClaims } from "@/server/claims";
import { ClaimsQueueClient } from "./ClaimsQueueClient";
import "./admin.css";

export const dynamic = "force-dynamic";

export default async function Page() {
  const userId = await getUserId();
  const allowed = await isAdmin(userId);

  if (!allowed) {
    return (
      <div className="adm">
        <ScreenTitle title="Claim review" />
        <div className="adm-list">
          <section className="adm-card">
            <p className="adm-forbidden">Forbidden: Pulse team reviewers only.</p>
          </section>
        </div>
      </div>
    );
  }

  const pending = await listClaims(userId, "pending");
  const venueNames = Object.fromEntries(fxVenues.map((v) => [v.id, v.name]));

  return <ClaimsQueueClient initialClaims={pending} venueNames={venueNames} nowIso={now().toISOString()} />;
}
