-- Expose our tables to the Supabase Data API. Newer projects don't grant this automatically.
-- Row-level security (0001) still decides which rows each signed-in user can see or change.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
