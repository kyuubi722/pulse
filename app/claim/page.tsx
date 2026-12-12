// OWNER: dev5. Claim form: contact name, role, work email, phone, evidence link, note. Shows "Under review, usually 1 to 2 business days".
import { getUserId } from "@/lib/auth";
import { fxVenues } from "@/server/_fixtures";
import { myClaim } from "@/server/claims";
import { ClaimFormClient } from "./ClaimFormClient";
import "./claim.css";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ venueId?: string }>;
}) {
  const { venueId = "" } = await searchParams;
  const userId = await getUserId();
  const existing = await myClaim(userId, venueId);

  return <ClaimFormClient venues={fxVenues} initialVenueId={venueId} initialClaim={existing} />;
}
