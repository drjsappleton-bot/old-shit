-- Old Shit: database schema, change log and security rules.
-- Run once in the Supabase SQL Editor. Safe to re-run: it only creates what is missing.

create extension if not exists pgcrypto;

-- People allowed in (Steve now, Karen at Christmas). Filled by 002_members.sql.
create table if not exists members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','developer')),
  added_at timestamptz not null default now()
);

create or replace function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid());
$$;

-- Settings: one row, editable on the Settings tab.
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  default_markup_pct numeric(6,2) not null default 25,
  nb_fee_pct numeric(5,2) not null default 5,
  monthly_rent numeric(10,2) not null default 1800,
  backup_frequency text not null default 'monthly' check (backup_frequency in ('weekly','biweekly','monthly','off')),
  backup_email text,
  snark_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict do nothing;

-- Her prefixes. Longest match wins (ARC before A).
create table if not exists categories (
  prefix text primary key,
  name text not null,
  confirmed boolean not null default false
);
insert into categories (prefix, name, confirmed) values
  ('A','Accessories',true),('ARC','Architecturals',true),('C','Chinese',true),
  ('CC','China and tableware',false),('F','Furniture',false),('G','Garden',false),
  ('L','Lighting',false),('M','Mirrors',false),('MIS','Miscellaneous',false),
  ('MISC','Miscellaneous',false),('P','Paintings',false),('R','Religious',false),
  ('RLG','Religious',false),('SS','Sterling silver',false)
on conflict do nothing;

-- Places and repairers, editable lists.
create table if not exists places (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('place','repairer')),
  sort int not null default 100,
  active boolean not null default true
);
insert into places (name, kind, sort) values
  ('Karen’s Hoard','place',1),('Nick Brock','place',2),('Storage 5097','place',3),
  ('Storage 5080','place',4),('eBay','place',5),('Auction house','place',6),
  ('Steve’s House','place',99),
  ('Fegen','repairer',1),('Albert','repairer',2),('Tony','repairer',3),('Michael','repairer',4)
on conflict do nothing;

-- Items: one row per piece. Never deleted; leaving stock is a status change.
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  tag_no text not null,
  prefix text references categories(prefix),
  title text not null,
  description text,
  source text,
  purchase_date date,
  purchase_price numeric(12,2) not null default 0,
  repair_cost numeric(12,2) not null default 0,
  shipping_cost numeric(12,2) not null default 0,
  all_in_cost numeric(12,2) generated always as (purchase_price + repair_cost + shipping_cost) stored,
  list_price numeric(12,2),
  price_mode text check (price_mode in ('default','percent','fixed','imported')),
  price_pct numeric(6,2),
  location text not null default 'Karen’s Hoard',
  status text not null default 'in_stock' check (status in
    ('in_stock','on_hold','sold_awaiting_payment','sold_paid','returned','given_away','kept_personally','broken_lost')),
  needs_tag boolean not null default false,
  out_for_repair boolean not null default false,
  notes text,
  imported_from text,
  import_raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists items_tag_unique on items (upper(tag_no));
create index if not exists items_search on items using gin (to_tsvector('simple', coalesce(tag_no,'')||' '||coalesce(title,'')||' '||coalesce(description,'')));

-- Repairs: one row per trip to a repairer.
create table if not exists repairs (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  repairer text not null,
  work text,
  sent_date date not null default current_date,
  estimate numeric(12,2),
  returned_date date,
  final_cost numeric(12,2),
  created_at timestamptz not null default now()
);

-- Item moves.
create table if not exists moves (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  from_location text,
  to_location text not null,
  moved_on date not null default current_date,
  created_at timestamptz not null default now()
);

-- Photos, stored in the private 'photos' bucket.
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references items(id),
  expense_id uuid,
  path text not null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- Nick Brock checks.
create table if not exists nb_checks (
  id uuid primary key default gen_random_uuid(),
  check_date date not null,
  amount numeric(12,2) not null,
  note text,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Sales. Fees are stored as saved, so changing Settings never rewrites history.
create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  sale_date date not null,
  sale_price numeric(12,2) not null,
  nb_fee_pct numeric(5,2) not null default 5,
  nb_fee numeric(12,2) generated always as (round(sale_price * nb_fee_pct / 100, 2)) stored,
  card_fee numeric(12,2) not null default 0,
  extra_comm numeric(12,2) not null default 0,
  net numeric(12,2) generated always as (sale_price - round(sale_price * nb_fee_pct / 100, 2) - card_fee - extra_comm) stored,
  buyer text,
  check_id uuid references nb_checks(id),
  paid boolean not null default false,
  note text,
  imported_from text,
  import_raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Expenses.
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  category text not null,
  amount numeric(12,2) not null,
  vendor text,
  note text,
  created_at timestamptz not null default now()
);

-- Change log: written by the database itself, so the app cannot skip it.
create table if not exists change_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  table_name text not null,
  row_id text,
  action text not null,
  old_values jsonb,
  new_values jsonb
);

create or replace function log_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.updated_at := now(); end if;
  insert into change_log (table_name, row_id, action, old_values, new_values)
  values (tg_table_name,
          coalesce(case when tg_op = 'DELETE' then old.id::text else new.id::text end, ''),
          tg_op,
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- updated_at only exists on some tables; use a variant without it for the rest.
create or replace function log_change_plain() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into change_log (table_name, row_id, action, old_values, new_values)
  values (tg_table_name,
          coalesce(case when tg_op = 'DELETE' then to_jsonb(old)->>'id' else to_jsonb(new)->>'id' end, ''),
          tg_op,
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return case when tg_op = 'DELETE' then old else new end;
end $$;

do $$
declare t text;
begin
  foreach t in array array['items','sales'] loop
    execute format('drop trigger if exists %I_log on %I', t, t);
    execute format('create trigger %I_log before insert or update or delete on %I for each row execute function log_change()', t, t);
  end loop;
  foreach t in array array['repairs','moves','photos','nb_checks','expenses','settings','places','categories'] loop
    execute format('drop trigger if exists %I_log on %I', t, t);
    execute format('create trigger %I_log after insert or update or delete on %I for each row execute function log_change_plain()', t, t);
  end loop;
end $$;

-- Security: row level security on every table. Members can read and write;
-- nobody can delete records or touch the change log.
do $$
declare t text;
begin
  foreach t in array array['settings','categories','places','items','repairs','moves','photos','nb_checks','sales','expenses'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists member_select on %I', t);
    execute format('drop policy if exists member_insert on %I', t);
    execute format('drop policy if exists member_update on %I', t);
    execute format('create policy member_select on %I for select to authenticated using (is_member())', t);
    execute format('create policy member_insert on %I for insert to authenticated with check (is_member())', t);
    execute format('create policy member_update on %I for update to authenticated using (is_member()) with check (is_member())', t);
  end loop;
end $$;
-- Photos may be removed (a bad picture); everything else has no delete policy.
drop policy if exists member_delete on photos;
create policy member_delete on photos for delete to authenticated using (is_member());

alter table change_log enable row level security;
drop policy if exists member_select on change_log;
create policy member_select on change_log for select to authenticated using (is_member());

alter table members enable row level security;
drop policy if exists member_select on members;
create policy member_select on members for select to authenticated using (is_member());

-- Private storage for photos and Excel snapshots.
insert into storage.buckets (id, name, public) values ('photos','photos',false), ('snapshots','snapshots',false)
on conflict (id) do nothing;
drop policy if exists "members read files" on storage.objects;
drop policy if exists "members add files" on storage.objects;
drop policy if exists "members remove photos" on storage.objects;
create policy "members read files" on storage.objects for select to authenticated
  using (bucket_id in ('photos','snapshots') and is_member());
create policy "members add files" on storage.objects for insert to authenticated
  with check (bucket_id in ('photos','snapshots') and is_member());
create policy "members remove photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and is_member());
