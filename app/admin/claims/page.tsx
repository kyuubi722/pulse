// OWNER: dev5. Review queue for the Pulse team: evidence link, contact details, Approve or Reject with a note. Reviewers only (isAdmin).
import { getUserId, isAdmin } from "@/lib/auth";
import { Card } from "@/components/ui";
import { listClaims } from "@/server/claims";
import { ClaimsQueueClient } from "./ClaimsQueueClient";

export const dynamic = "force-dynamic";

export default async function Page() {
  const userId = await getUserId();
  const allowed = await isAdmin(userId);

  if (!allowed) {
    return (
      <section style={{ display: "grid", gap: "var(--space-4)" }}>
        <h1 style={{ margin: 0, fontSize: "var(--text-2xl)" }}>Claim review</h1>
        <Card>
          <p style={{ margin: 0, color: "var(--danger)" }}>
            Forbidden: Pulse team reviewers only.
          </p>
        </Card>
      </section>
    );
  }

  const pending = await listClaims(userId, "pending");

  return (
    <section style={{ display: "grid", gap: "var(--space-4)" }}>
      <h1 style={{ margin: 0, fontSize: "var(--text-2xl)" }}>Claim review</h1>
      <ClaimsQueueClient initialClaims={pending} />
    </section>
  );
}
