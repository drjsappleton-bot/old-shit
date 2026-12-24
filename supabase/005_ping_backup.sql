-- Keep-alive (superseded by 010_heartbeat.sql; still called as a fallback) calls this so the free project isn't
-- paused for inactivity. It returns the time and reads no data.
create or replace function public.ping() returns timestamptz
language sql stable security definer set search_path = public as $$ select now() $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

-- Backup email: when the last one went out.
alter table settings add column if not exists last_backup_at timestamptz;

-- Price tags: wording kept on the item. Empty means "use the default".
alter table items add column if not exists dimensions text;
alter table items add column if not exists tag_blurb text;
alter table items add column if not exists tag_price_note text;
alter table items add column if not exists tag_code text;

-- The backup job signs in with the secret key (service_role). It may read
-- everything it emails and record when it last sent, nothing more.
grant usage on schema public to service_role;
grant select on settings, items, sales, expenses, nb_checks, change_log to service_role;
grant update (last_backup_at) on settings to service_role;
