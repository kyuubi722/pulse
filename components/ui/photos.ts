import artists from "@/seed/artists.json";

// shortcut: mock demo photos keyed by seed id (venues in public/venues, artists hotlinked from Deezer); replace with an uploaded photo field per venue and artist.
const VENUES = new Set(Array.from({ length: 18 }, (_, i) => `v${i + 1}`));
const ARTISTS = new Map(artists.flatMap((a) => ("photoUrl" in a && a.photoUrl ? [[a.id, a.photoUrl] as const] : [])));

export const venuePhoto = (id?: string) => (id && VENUES.has(id) ? `/venues/${id}.jpg` : undefined);
export const artistPhoto = (id?: string) => (id ? ARTISTS.get(id) : undefined);
