-- Keep-alive heartbeat. Supabase pauses free projects that lack "sufficient"
-- database activity in a week, without saying exactly what counts. A bare
-- ping() call (005) still drew a pause, so the GitHub job now writes a real
-- row and reads it back. One row, holding only the time of the last beat.
create table if not exists public.heartbeat (
  id int primary key default 1 check (id = 1),
  beat_at timestamptz not null default now(),
  beats bigint not null default 0
);
alter table public.heartbeat enable row level security;

-- Write: only through this function, so anon cannot put anything else there.
create or replace function public.heartbeat() returns timestamptz
language sql volatile security definer set search_path = public as $$
  insert into public.heartbeat as h (id, beat_at, beats) values (1, now(), 1)
  on conflict (id) do update set beat_at = now(), beats = h.beats + 1
  returning beat_at;
$$;
revoke all on function public.heartbeat() from public;
grant execute on function public.heartbeat() to anon, authenticated;

-- Read: anon may read this one table (a timestamp and a counter), nothing else.
revoke all on public.heartbeat from anon, authenticated;
grant select on public.heartbeat to anon;
drop policy if exists heartbeat_read on public.heartbeat;
create policy heartbeat_read on public.heartbeat for select to anon using (true);

select public.heartbeat() as first_beat;
