// FROZEN CONTRACT. Do not edit on a dev branch. Changes go through a PR to main
// that every dev approves (see RULES.md). Add module-private types in your own folder.

export type Level = "quiet" | "warming" | "busy" | "packed";
// Where a pin's level comes from: the venue's own status, guest reports, both, or people going (pre-night).
export type Source = "venue" | "guests" | "both" | "going";
export type CrowdLevel = "quiet" | "busy" | "packed"; // what a guest or the venue taps
export type Trend = "up" | "down" | "flat";
export type Role = "goer" | "owner" | "manager";

export interface Venue {
  id: string;
  name: string;
  lat: number;
  lng: number;
  capacity: number;
  address?: string;
  googleMapsUrl?: string;
  claimed: boolean;
}

export interface Artist {
  id: string;
  name: string;
  spotifyId?: string;
  tags: string[]; // "ro_urban" marks the Romanian urban artists we import against
  photoUrl?: string;
  pending?: boolean; // added by an organizer, not yet verified or merged
}

export interface EventRow {
  id: string;
  venueId: string;
  title: string;
  startsAt: string; // ISO
  endsAt: string; // ISO
  status: "draft" | "open" | "ended";
  entry: "free" | "ticketed";
  minAge?: number; // shown, never checked
  ticketUrl?: string; // where to buy, or the official venue page
  description?: string;
}

export interface SetRow {
  id: string;
  eventId: string;
  artistId: string;
  startsAt: string;
  endsAt: string;
  status: "scheduled" | "live" | "done";
}

// One pin on the map. level is null when there is not enough data.
export interface MapVenue {
  venueId: string;
  name: string;
  lat: number;
  lng: number;
  level: Level | null;
  trend: Trend;
  source: Source | null;
  lowConfidence: boolean; // venue status and guest reports disagree by two levels or more
  goingCount: number;
  notEnoughData: boolean;
  nowPlaying?: string;
  upNext?: string;
}

export interface VenuePageData extends MapVenue {
  event?: EventRow;
  sets: (SetRow & { artistName: string })[];
  googleMapsUrl?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  kind: "lineup_added" | "starting_soon" | "on_stage";
  setId: string;
  body: string;
  createdAt: string;
  readAt?: string;
}

export interface ReportResult {
  ok: boolean;
  reason?: "outside_venue" | "too_soon" | "no_event" | "invalid_level";
}

export interface GoingResult {
  ok: boolean;
  going: boolean; // state after the call
  goingCount: number;
}

export interface StatusResult {
  ok: boolean;
  reason?: "not_allowed" | "event_not_open";
}

export interface DiscoverFilters {
  date?: string; // YYYY-MM-DD, default tonight
  tag?: string; // genre tag
  entry?: "free" | "ticketed";
  maxMinAge?: number;
  q?: string; // venue or artist name
}

export interface EventListItem {
  event: EventRow;
  venueName: string;
  venueId: string;
  headliners: string[];
  nowPlaying?: string;
  level: Level | null;
  source: Source | null;
  goingCount: number;
  tasteMatches: string[]; // names of artists from the signed-in user's taste profile who play
}

export interface EventPageData extends EventListItem {
  sets: (SetRow & { artistName: string })[];
  googleMapsUrl?: string;
  lowConfidence: boolean;
}

export type ClaimStatus = "pending" | "approved" | "rejected";

export interface NewVenue {
  name: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface ClaimRequest {
  id: string;
  venueId?: string; // set when claiming a listed venue
  newVenue?: NewVenue; // set when the venue is not listed yet; a reviewer creates it on approval
  userId: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactPhone?: string;
  evidenceUrl: string; // the venue's page that lists them, or their ticketing or business page
  note?: string;
  status: ClaimStatus;
  reviewedBy?: string;
  reviewNote?: string;
  createdAt: string;
}

export interface ProfileData {
  userId: string;
  displayName: string;
  taste: { artist: Artist; rank: number; following: boolean }[];
}
