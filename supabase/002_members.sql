-- Run after creating a login under Authentication > Users (tick "Auto Confirm User").
-- New logins become members. The first login (Steve) is the developer; later ones (Karen) are owners.
insert into members (user_id, role)
select id, case when not exists (select 1 from members) then 'developer' else 'owner' end
from auth.users
where id not in (select user_id from members)
order by created_at
on conflict do nothing;
select u.email, m.role from members m join auth.users u on u.id = m.user_id;
