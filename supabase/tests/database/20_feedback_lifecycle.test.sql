-- Feedback and the welcome/nudge emails: who is due what, once each, never after opting out, and
-- users can't read or write any of it directly.
begin;
select plan(8);

insert into auth.users (id, email, created_at) values
  ('66666666-6666-4666-8666-666666666661', 'new@example.com', now() - interval '1 hour'),
  ('66666666-6666-4666-8666-666666666662', 'stuck@example.com', now() - interval '3 days'),
  ('66666666-6666-4666-8666-666666666663', 'old@example.com', now() - interval '30 days');

select results_eq(
  $$ select kind from public.lifecycle_due(50) where email = 'new@example.com' $$,
  $$ values ('welcome'::text) $$,
  'a new sign-up is due the welcome email'
);
select results_eq(
  $$ select kind from public.lifecycle_due(50) where email = 'stuck@example.com' $$,
  $$ values ('nudge_gmail'::text) $$,
  'someone who never connected Gmail after a day is due the nudge'
);
select is_empty(
  $$ select 1 from public.lifecycle_due(50) where email = 'old@example.com' $$,
  'people from long ago get nothing'
);

insert into public.lifecycle_emails (user_id, kind) values ('66666666-6666-4666-8666-666666666661', 'welcome');
select is_empty(
  $$ select 1 from public.lifecycle_due(50) where email = 'new@example.com' $$,
  'each email goes once'
);
update public.profiles set product_emails = false where user_id = '66666666-6666-4666-8666-666666666662';
select is_empty(
  $$ select 1 from public.lifecycle_due(50) where email = 'stuck@example.com' $$,
  'nothing after unsubscribing'
);

set local role authenticated;
select throws_ok($$ select * from public.feedback $$, '42501', null, 'users cannot read feedback');
select throws_ok($$ update public.profiles set product_emails = true $$, '42501', null, 'users cannot change the email setting directly');
select throws_ok($$ select * from public.lifecycle_due(5) $$, '42501', null, 'users cannot see who is due emails');

select * from finish();
rollback;
