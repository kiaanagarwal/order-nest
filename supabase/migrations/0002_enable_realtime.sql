-- Admin dashboard/orders pages subscribe to postgres_changes on `orders`.
-- Tables must be explicitly added to the supabase_realtime publication for
-- that to receive any events.

alter publication supabase_realtime add table orders;
