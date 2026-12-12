// OWNER: dev4. Venue, date, times, capacity, lineup with set times, entry (free or ticketed), minimum age, buy link, description, Open tonight.
import { notFound } from "next/navigation";
import { DEMO_MODE } from "@/lib/config";
import { serverDb } from "@/lib/supabase";
import { now } from "@/lib/time";
import { fxVenues } from "@/server/_fixtures";
import { EventBuilderForm } from "@/components/org/EventBuilderForm";
import { defaultEventDate } from "@/components/org/eventForm";

async function loadVenueMeta(venueId: string): Promise<{ id: string; name: string; capacity: number } | null> {
  try {
    const { data, error } = await serverDb()
      .from("venues")
      .select("id, name, capacity")
      .eq("id", venueId)
      .maybeSingle();
    if (!error && data) {
      return { id: data.id as string, name: data.name as string, capacity: data.capacity as number };
    }
  } catch {
    // Fall through to fixture lookup when local Supabase is offline.
  }
  const fx = fxVenues.find((v) => v.id === venueId);
  return fx ? { id: fx.id, name: fx.name, capacity: fx.capacity } : null;
}

export default async function Page({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const venue = await loadVenueMeta(venueId);
  if (!venue) notFound();

  return (
    <EventBuilderForm
      venueId={venue.id}
      venueName={venue.name}
      defaultCapacity={venue.capacity}
      initialDate={defaultEventDate(now())}
      demoMode={DEMO_MODE}
    />
  );
}
