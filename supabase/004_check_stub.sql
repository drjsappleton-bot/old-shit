-- Check stubs: keep the check number, the stub photo and the pasted text,
-- so every close-out can be traced back to the paper.
alter table nb_checks add column if not exists check_no text;
alter table nb_checks add column if not exists photo_path text;
alter table nb_checks add column if not exists stub_text text;

-- How-to tips: on until Karen turns them off.
alter table settings add column if not exists show_tips boolean not null default true;
