// OWNER: dev5.
import Link from "next/link";
import { getUserId } from "@/lib/auth";
import { Card } from "@/components/ui";
import { acceptManagerInvite } from "@/server/claims";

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
    <section style={{ display: "grid", gap: "var(--space-4)" }}>
      <h1 style={{ margin: 0, fontSize: "var(--text-2xl)" }}>Manager invite</h1>
      <Card style={{ display: "grid", gap: "var(--space-3)" }}>
        {result.ok && result.venueId ? (
          <>
            <p style={{ margin: 0 }}>You now have manager access to venue <strong>{result.venueId}</strong>.</p>
            <div>
              <Link href={`/org/${result.venueId}`} className="pulse-btn pulse-btn--primary pulse-btn--md">
                Open organizer area
              </Link>
            </div>
          </>
        ) : (
          <p style={{ margin: 0, color: "var(--danger)" }}>
            Invite could not be accepted ({result.reason ?? "invalid"}).
          </p>
        )}
      </Card>
    </section>
  );
}
