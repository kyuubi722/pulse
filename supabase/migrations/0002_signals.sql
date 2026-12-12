-- OWNER: dev1. Indexes for the signal reads (going per event, latest status per event, recent reports per venue).
-- The map and discovery queries aggregate in TypeScript through lib/heat, so no view is needed at this data size.
create index going_event on going (event_id);
create index venue_status_event_at on venue_status (event_id, at desc);
create index reports_venue_at on reports (venue_id, at desc);
