// Usage: npx tsx seed/load.ts   (needs `npm run db:start` and .env.local)
import { serverDb } from "@/lib/supabase";
import { normalizeName } from "@/lib/names";
import { now } from "@/lib/time";
import { bucharestDay, dayShiftMs, shiftIso } from "./shift";
import venues from "./venues.json";
import artists from "./artists.json";
import events from "./events.json";
import sets from "./sets.json";


export async function loadSeed() {
  const db = serverDb();
  const shift = dayShiftMs(bucharestDay(now()));
  const sh = (iso: string) => shiftIso(iso, shift);
  const put = async (table: string, rows: object[]) => {
    const { error } = await db.from(table).upsert(rows);
    if (error) throw new Error(`${table}: ${error.message}`);
  };
  await put("venues", venues.map((v) => ({ id: v.id, name: v.name, lat: v.lat, lng: v.lng, capacity: v.capacity, address: (v as { address?: string }).address, google_maps_url: (v as { googleMapsUrl?: string }).googleMapsUrl, claimed: v.claimed })));
  await put("artists", artists.map((a) => ({ id: a.id, name: a.name, name_key: normalizeName(a.name), spotify_id: (a as { spotifyId?: string }).spotifyId, tags: a.tags, photo_url: (a as { photoUrl?: string }).photoUrl })));
  await put("events", events.map((e) => ({ id: e.id, venue_id: e.venueId, title: e.title, starts_at: sh(e.startsAt), ends_at: sh(e.endsAt), status: e.status, entry: e.entry, min_age: (e as { minAge?: number }).minAge, ticket_url: (e as { ticketUrl?: string }).ticketUrl, description: (e as { description?: string }).description })));
  await put("sets", sets.map((s) => ({ id: s.id, event_id: s.eventId, artist_id: s.artistId, starts_at: sh(s.startsAt), ends_at: sh(s.endsAt), status: s.status })));
  console.log(`loaded ${venues.length} venues, ${artists.length} artists, ${events.length} events, ${sets.length} sets (shift ${shift / 86_400_000} days)`);
}

if (process.argv[1]?.endsWith("load.ts")) {
  process.loadEnvFile(".env.local");
  loadSeed().catch((e) => { console.error(e); process.exit(1); });
}
