-- One-button Christmas delivery (.github/workflows/deliver-present.yml).
-- The job asks for one step at a time, and each finished step is recorded, so
-- pressing the button twice, or again after a failure, never sends anything twice.
-- Karen's address is kept here and not in the repository, which is public:
--   insert into archive.delivery (email) values ('...') on conflict (id) do update set email = excluded.email;
create schema if not exists archive;
create table if not exists archive.delivery (
  id int primary key default 1 check (id = 1),
  email text not null,
  not_before timestamptz not null default '2026-12-25 18:00+00',  -- noon Central on Christmas Day
  install_sent_at timestamptz,
  settings_at timestamptz,
  backup_sent_at timestamptz
);
alter table archive.delivery enable row level security;

create or replace function public.deliver_present(step text default 'look') returns jsonb
language plpgsql security definer set search_path = public as $$
declare d archive.delivery;
begin
  select * into d from archive.delivery where id = 1 for update;
  if not found then raise exception 'No delivery address is set.'; end if;
  if step <> 'look' and now() < d.not_before then raise exception 'Too early.'; end if;
  if step = 'install' then
    update archive.delivery set install_sent_at = now() where id = 1;
  elsif step = 'settings' then
    update settings set backup_email = d.email, show_tips = true, updated_at = now() where id = 1;
    update archive.delivery set settings_at = now() where id = 1;
  elsif step = 'backup' then
    update archive.delivery set backup_sent_at = now() where id = 1;
  elsif step <> 'look' then raise exception 'Unknown step.';
  end if;
  select * into d from archive.delivery where id = 1;
  return to_jsonb(d) || jsonb_build_object('open', now() >= d.not_before);
end $$;
-- Only the GitHub job's secret key may call it, never the app or the public.
revoke all on function public.deliver_present(text) from public, anon, authenticated;
grant execute on function public.deliver_present(text) to service_role;
