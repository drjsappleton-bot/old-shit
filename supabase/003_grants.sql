-- Newer Supabase projects do not grant table access to signed-in users by default.
-- Row level security (001) still decides which rows a member can see.
grant usage on schema public to authenticated;
grant select, insert, update on settings, categories, places, items, repairs, moves, photos, nb_checks, sales, expenses to authenticated;
grant delete on photos to authenticated;
grant select on change_log, members to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on all tables in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated;
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as granted
from information_schema.role_table_grants where grantee = 'authenticated' and table_schema = 'public'
group by table_name order by table_name;
