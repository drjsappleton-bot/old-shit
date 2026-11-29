-- When an item started needing a tag, so the app can highlight ones waiting over 30 days.
alter table items add column if not exists needs_tag_since date;
update items set needs_tag_since = coalesce(purchase_date, created_at::date) where needs_tag and needs_tag_since is null;

create or replace function set_needs_tag_since() returns trigger language plpgsql as $$
begin
  if new.needs_tag and (tg_op = 'INSERT' or not coalesce(old.needs_tag, false)) then
    new.needs_tag_since := coalesce(new.needs_tag_since, new.purchase_date, current_date);
    if tg_op = 'UPDATE' then new.needs_tag_since := current_date; end if;
  elsif not new.needs_tag then
    new.needs_tag_since := null;
  end if;
  return new;
end $$;

drop trigger if exists items_needs_tag_since on items;
create trigger items_needs_tag_since before insert or update of needs_tag on items
  for each row execute function set_needs_tag_since();

-- When she expects a repair back. Past this date the repair flag turns bright red (otherwise after 60 days).
alter table repairs add column if not exists expected_back date;

-- "Delete item" in the app: hides the item but keeps the row and its history (nothing is ever hard-deleted).
alter table items drop constraint if exists items_status_check;
alter table items add constraint items_status_check check (status in
  ('in_stock','on_hold','sold_awaiting_payment','sold_paid','returned','given_away','kept_personally','broken_lost','deleted'));
