-- Photos: when the picture was taken (read from the phone's photo, when it
-- says) and its file name, so she can find the full-quality original in Photos.
alter table photos add column if not exists taken_at timestamptz;
alter table photos add column if not exists orig_name text;

-- Storage panel: files and space used, by kind, for signed-in members only.
create or replace function public.storage_usage()
returns table(kind text, files bigint, bytes bigint)
language sql stable security definer set search_path = public, storage as $$
  select case
      when o.bucket_id = 'snapshots' then 'Excel backups'
      when o.name like 'thumbs/%' then 'Small copies'
      when o.name like 'receipts/%' then 'Purchase receipts'
      when o.name like 'checks/%' then 'Check stubs'
      else 'Item photos' end,
    count(*), coalesce(sum((o.metadata->>'size')::bigint), 0)
  from storage.objects o
  where o.bucket_id in ('photos', 'snapshots') and public.is_member()
  group by 1 order by 3 desc;
$$;
revoke all on function public.storage_usage() from public;
grant execute on function public.storage_usage() to authenticated;
