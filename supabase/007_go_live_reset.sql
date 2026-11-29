-- Go-live reset. Everything done in the app after the workbook import (the
-- testing period with Steve, Monece and Nicole) is thrown away on Christmas:
--   * rows added since the cutoff are removed (items, sales, checks, expenses,
--     moves, repairs, photo records), and
--   * items and sales that people edited since the cutoff go back to how they
--     were just before the first such edit (the change log keeps that copy).
-- Then Karen's latest workbook is imported on top.
-- Kept: logins and members, settings, categories, places, the change log.
-- Every removed row is copied to archive.removed first, so nothing is lost
-- for good. Photo files stay in storage; only their records are removed.
-- Only the developer can run it, from Settings > Developer in the app.

create schema if not exists archive;
revoke all on schema archive from public, anon, authenticated;
create table if not exists archive.removed (
  removed_at timestamptz not null default now(),
  table_name text not null,
  row_data jsonb not null
);
alter table archive.removed enable row level security;

create or replace function go_live_cutoff() returns timestamptz
language sql immutable as $$ select timestamptz '2026-11-28 23:01:00+00' $$;

create or replace function go_live_is_dev() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid() and role = 'developer')
$$;

-- What a reset would remove or undo, without changing anything.
create or replace function go_live_preview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c timestamptz := go_live_cutoff();
begin
  if not go_live_is_dev() then raise exception 'Only the developer can do this.'; end if;
  return jsonb_build_object(
    'cutoff', c,
    'items_added', (select count(*) from items where created_at > c),
    'items_edited', (select count(distinct l.row_id) from change_log l join items i on i.id::text = l.row_id
                     where l.table_name = 'items' and l.action = 'UPDATE' and l.user_id is not null and l.at > c and i.created_at <= c),
    'sales_added', (select count(*) from sales s where s.created_at > c or s.item_id in (select id from items where created_at > c)),
    'sales_edited', (select count(distinct l.row_id) from change_log l join sales s on s.id::text = l.row_id
                     where l.table_name = 'sales' and l.action = 'UPDATE' and l.user_id is not null and l.at > c and s.created_at <= c),
    'checks_added', (select count(*) from nb_checks where created_at > c),
    'expenses_added', (select count(*) from expenses where created_at > c),
    'moves_added', (select count(*) from moves where created_at > c),
    'repairs_added', (select count(*) from repairs where created_at > c),
    'photos_added', (select count(*) from photos where created_at > c));
end $$;

-- Put one table's edited rows back to their state before the first edit by a person after the cutoff.
create or replace function go_live_revert(tbl text) returns int
language plpgsql security definer set search_path = public as $$
declare c timestamptz := go_live_cutoff(); cols text; n int;
begin
  select string_agg(format('%I = r.%I', column_name, column_name), ', ')
    into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = tbl and is_generated = 'NEVER'
     and column_name not in ('id', 'created_at');
  execute format($f$
    with first_edit as (
      select distinct on (row_id) row_id, old_values from change_log
       where table_name = %L and action = 'UPDATE' and user_id is not null and at > %L
       order by row_id, at)
    update %I t set %s
      from first_edit f, jsonb_populate_record(null::%I, f.old_values) r
     where t.id::text = f.row_id and t.created_at <= %L$f$, tbl, c, tbl, cols, tbl, c);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function go_live_reset() returns jsonb
language plpgsql security definer set search_path = public as $$
declare c timestamptz := go_live_cutoff(); before jsonb := go_live_preview();
begin
  if not go_live_is_dev() then raise exception 'Only the developer can do this.'; end if;

  -- Remove what was added (children first), keeping a copy of each row.
  with gone as (delete from photos where created_at > c or item_id in (select id from items where created_at > c)
                or expense_id in (select id from expenses where created_at > c) returning *)
    insert into archive.removed (table_name, row_data) select 'photos', to_jsonb(gone) from gone;
  with gone as (delete from repairs where created_at > c or item_id in (select id from items where created_at > c) returning *)
    insert into archive.removed (table_name, row_data) select 'repairs', to_jsonb(gone) from gone;
  with gone as (delete from moves where created_at > c or item_id in (select id from items where created_at > c) returning *)
    insert into archive.removed (table_name, row_data) select 'moves', to_jsonb(gone) from gone;
  with gone as (delete from sales where created_at > c or item_id in (select id from items where created_at > c) returning *)
    insert into archive.removed (table_name, row_data) select 'sales', to_jsonb(gone) from gone;

  -- Undo edits to older sales (for example a test "Close out" marking them paid), then drop new checks.
  perform go_live_revert('sales');
  update sales set check_id = null where check_id in (select id from nb_checks where created_at > c);
  with gone as (delete from nb_checks where created_at > c returning *)
    insert into archive.removed (table_name, row_data) select 'nb_checks', to_jsonb(gone) from gone;
  with gone as (delete from expenses where created_at > c returning *)
    insert into archive.removed (table_name, row_data) select 'expenses', to_jsonb(gone) from gone;
  with gone as (delete from items where created_at > c returning *)
    insert into archive.removed (table_name, row_data) select 'items', to_jsonb(gone) from gone;

  -- Undo edits to the imported items. needs_tag_since is set again afterwards
  -- because the needs-tag trigger would otherwise stamp it with today.
  perform go_live_revert('items');
  with first_edit as (
    select distinct on (row_id) row_id, old_values from change_log
     where table_name = 'items' and action = 'UPDATE' and user_id is not null and at > c
     order by row_id, at)
  update items t set needs_tag_since = (f.old_values->>'needs_tag_since')::date
    from first_edit f where t.id::text = f.row_id;

  insert into change_log (table_name, row_id, action, new_values)
  values ('*', '', 'GO_LIVE_RESET', jsonb_build_object('undid', before));
  return before;
end $$;

revoke all on function go_live_preview(), go_live_reset(), go_live_revert(text), go_live_is_dev(), go_live_cutoff() from public, anon;
grant execute on function go_live_preview(), go_live_reset() to authenticated;
