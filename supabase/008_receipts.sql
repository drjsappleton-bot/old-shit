-- Receipt pictures for an item (documentation for her records and the CPA).
-- Stored with the item photos, marked as kind 'receipt' so they stay out of the photo gallery.
alter table photos add column if not exists kind text not null default 'photo';
alter table photos drop constraint if exists photos_kind_check;
alter table photos add constraint photos_kind_check check (kind in ('photo', 'receipt'));
