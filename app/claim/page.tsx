// OWNER: dev5. Claim form: contact name, role, work email, phone, evidence link, note. Shows "Under review, usually 1 to 2 business days".
import { getUserId } from "@/lib/auth";
import { fxVenues } from "@/server/_fixtures";
import { myClaim } from "@/server/claims";
import { ClaimFormClient } from "./ClaimFormClient";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ venueId?: string }>;
}) {
  const { venueId = "" } = await searchParams;
  const userId = await getUserId();
  const existing = await myClaim(userId, venueId);

  return (
    <section style={{ display: "grid", gap: "var(--space-4)" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "var(--text-2xl)" }}>Claim a venue</h1>
        <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: "var(--text-sm)" }}>
          Pulse team reviewers verify every claim before granting organizer access.
        </p>
      </div>
      <ClaimFormClient venues={fxVenues} initialVenueId={venueId} initialClaim={existing} />
    </section>
  );
}
