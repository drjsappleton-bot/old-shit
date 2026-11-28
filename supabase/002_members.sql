-- Run after creating your login under Authentication > Users.
-- Adds every existing login as a member. Run again at Christmas after adding Karen's login.
insert into members (user_id, role)
select id, 'developer' from auth.users
on conflict do nothing;
select u.email, m.role from members m join auth.users u on u.id = m.user_id;
