-- OWNER: dev1. Removing an artist from a lineup deletes the set; its alerts go with it instead of blocking the delete.
alter table notifications drop constraint notifications_set_id_fkey;
alter table notifications add constraint notifications_set_id_fkey foreign key (set_id) references sets(id) on delete cascade;
