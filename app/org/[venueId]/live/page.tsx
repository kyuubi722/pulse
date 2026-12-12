// OWNER: dev4. Now on stage button, set time edits, and the venue status (Quiet, Busy, Packed).
import { notFound } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { now } from "@/lib/time";
import { getVenueLiveState } from "@/server/events";
import { LiveStagePanel } from "@/components/org/LiveStagePanel";

export default async function Page({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const state = await getVenueLiveState(venueId);
  if (!state) notFound();

  return (
    <LiveStagePanel
      venueId={state.venue.id}
      venueName={state.venue.name}
      event={state.event}
      initialSets={state.sets}
      initialVenueStatus={state.currentVenueStatus}
      demoMode={DEMO_MODE}
      nowIso={now().toISOString()}
    />
  );
}
