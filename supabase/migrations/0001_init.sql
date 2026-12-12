-- OWNER: dev1. Whole schema in one place so every stream's tables exist from hour 0.
create table venues (
  id text primary key, name text not null, lat double precision not null, lng double precision not null,
  capacity int not null, address text, google_maps_url text, claimed boolean not null default false
);
create table artists (
  id text primary key, name text not null, name_key text not null, spotify_id text, tags text[] not null default '{}', photo_url text,
  pending boolean not null default false
);
create table events (
  id text primary key, venue_id text not null references venues(id), title text not null,
  starts_at timestamptz not null, ends_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft','open','ended')),
  entry text not null default 'free' check (entry in ('free','ticketed')),
  min_age int, ticket_url text, description text,
  check (ends_at > starts_at)
);
create table sets (
  id text primary key, event_id text not null references events(id), artist_id text not null references artists(id),
  starts_at timestamptz not null, ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','done'))
);
create table going ( -- a goer taps "I'm going tonight"
  event_id text not null references events(id), user_id text not null, at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table venue_status ( -- the organizer's own one-tap level, set from the lineup page
  id bigserial primary key, event_id text not null references events(id),
  level text not null check (level in ('quiet','busy','packed')), at timestamptz not null default now(), by_user text not null
);
create table ticket_clicks ( -- outbound clicks to the buy link, for the organizer's demand counters
  id bigserial primary key, event_id text not null references events(id), user_id text, at timestamptz not null default now()
);
create table reports ( -- a guest taps how busy it is, inside the venue geofence
  id bigserial primary key, venue_id text not null references venues(id), user_id text not null,
  level text not null check (level in ('quiet','busy','packed')), at timestamptz not null default now()
);
create table profiles (user_id text primary key, display_name text not null default '', created_at timestamptz not null default now());
create table taste ( -- built by the Spotify import; matched artists only; following is a separate choice
  user_id text not null, artist_id text not null references artists(id), rank int not null,
  primary key (user_id, artist_id)
);
create table follows (user_id text not null, artist_id text not null references artists(id), primary key (user_id, artist_id));
create table notifications (
  id bigserial primary key, user_id text not null, kind text not null check (kind in ('lineup_added','starting_soon','on_stage')),
  set_id text not null references sets(id), body text not null, created_at timestamptz not null default now(), read_at timestamptz,
  unique (user_id, set_id, kind)
);
create table push_subscriptions (user_id text not null, endpoint text primary key, p256dh text not null, auth text not null);
create table venue_members (venue_id text not null references venues(id), user_id text not null,
  role text not null check (role in ('owner','manager')), primary key (venue_id, user_id));
create table claims ( -- reviewed by a person on the Pulse team
  id bigserial primary key, venue_id text references venues(id), user_id text not null,
  new_venue_name text, new_venue_address text, new_venue_lat double precision, new_venue_lng double precision, -- set when the venue is not listed
  contact_name text not null, contact_role text not null, contact_email text not null, contact_phone text,
  evidence_url text not null, note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by text, review_note text, created_at timestamptz not null default now()
);
create index artists_name_key on artists (name_key);

alter publication supabase_realtime add table going, reports, venue_status, sets, notifications;
