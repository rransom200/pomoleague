begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

-- two users sign up and the trigger should make their profiles
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'alice@test.com', '{"username": "alice"}'),
  ('00000000-0000-0000-0000-000000000002', 'bob@test.com', '{"username": "bob"}');

-- test: signup creates a profile
select is(
  (select (username, tier, rp)::text from public.profiles where id = '00000000-0000-0000-0000-000000000001'),
  '(alice,0,0)',
  'signing up creates a bronze v profile with the username'
);

-- act as alice
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000001"}';

-- test: rls blocks sessions for other users
select throws_ok(
  $$ insert into public.sessions (user_id, focus_minutes, break_every, break_minutes)
     values ('00000000-0000-0000-0000-000000000002', 25, 25, 0) $$,
  '42501', null,
  'a user cannot start a session for someone else'
);

-- test: sessions cannot be completed early
insert into public.sessions (user_id, focus_minutes, break_every, break_minutes)
  values ('00000000-0000-0000-0000-000000000001', 25, 25, 0);
select throws_ok(
  $$ select public.end_session(false) $$,
  'P0001', 'Session is not finished yet',
  'a session cannot be completed before its time is up'
);
select public.end_session(true);

-- as the admin give alice silver iii 90 rp and a session that already ran 25 min
reset role;
update public.profiles set tier = 7, rp = 90 where id = '00000000-0000-0000-0000-000000000001';
insert into public.sessions (user_id, focus_minutes, break_every, break_minutes, started_at)
  values ('00000000-0000-0000-0000-000000000001', 25, 25, 0, now() - interval '25 minutes');
set local role authenticated;

-- test: completing a session earns rp and promotes
-- 25 min x 0.9 = 23 rp so 90 + 23 promotes to tier 8 with 13 rp
select public.end_session(false);
select is(
  (select (tier, rp)::text from public.profiles where id = '00000000-0000-0000-0000-000000000001'),
  '(8,13)',
  'completing a session earns rp and promotes'
);

-- alice creates a group and the admin saves its invite code for bob
select public.create_group('Study Crew');
reset role;
do $$ begin
  perform set_config('test.invite_code', (select invite_code from public.groups where name = 'Study Crew'), true);
end $$;

-- act as bob
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000002"}';

-- test: joining a group with an invite code
select public.join_group(current_setting('test.invite_code'));
select is((select count(*)::int from public.group_members), 2, 'a user can join a group with its invite code');

select * from finish();
rollback;