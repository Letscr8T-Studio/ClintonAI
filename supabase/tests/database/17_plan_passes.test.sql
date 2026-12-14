-- Pro passes: the console's user list shows each plan, and users can't give themselves one.
begin;
select plan(4);

insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'cara@example.com');
update public.profiles set plan = 'pro', plan_until = '2027-01-14', plan_note = 'Team member'
  where user_id = '33333333-3333-3333-3333-333333333333';

select results_eq(
  $$ select plan, plan_until, plan_note from public.owner_users() where email = 'cara@example.com' $$,
  $$ values ('pro'::text, '2027-01-14'::timestamptz, 'Team member'::text) $$,
  'the console sees the plan, when it ends and why'
);
select throws_ok(
  $$ update public.profiles set plan_note = repeat('x', 121) where user_id = '33333333-3333-3333-3333-333333333333' $$,
  '23514', null, 'notes are kept short'
);

set local role authenticated;
select throws_ok($$ update public.profiles set plan_until = null $$, '42501', null, 'users cannot extend a pass');
select throws_ok($$ select * from public.owner_users() $$, '42501', null, 'users cannot list everyone');

select * from finish();
rollback;
