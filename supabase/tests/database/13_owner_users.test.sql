-- Founders console → Users: one row per app user with counts only, and only the server can call it.
begin;
select plan(5);

insert into auth.users (id, email, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'ada@example.com', now() - interval '2 days'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com', now());
update public.profiles set display_name = 'Ada Obi', onboarded_at = now(), signature = 'Ada'
  where user_id = '11111111-1111-1111-1111-111111111111';
insert into public.connected_accounts (id, user_id, provider, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'google', 'ada@gmail.com');
insert into public.emails (user_id, account_id, subject, to_recipients, send_at, status, sent_at, safe_send, findings_count) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'One', '["a@x.co"]', now(), 'sent', now(), false, 2),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'Two', '["a@x.co"]', now(), 'sent', now(), true, 0),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'Three', '["a@x.co"]', now(), 'cancelled', null, false, 1);

select is(
  (select count(*)::int from public.owner_users() where email in ('ada@example.com', 'ben@example.com')),
  2, 'one row per person who signed up'
);
select results_eq(
  $$ select name, gmail, emails_sent, emails_cancelled, safe_sends, mistakes_caught, has_signature, has_brand
     from public.owner_users() where email = 'ada@example.com' $$,
  $$ values ('Ada Obi'::text, 'ada@gmail.com'::text, 2, 1, 1, 3, true, false) $$,
  'counts sent, cancelled, Safe Send and mistakes caught'
);
select is((select email from public.owner_users() limit 1), 'ben@example.com', 'newest first');
select is(
  (select emails_sent from public.owner_users() where email = 'ben@example.com'), 0,
  'someone who has done nothing yet shows zeros'
);

set local role authenticated;
select throws_ok($$ select * from public.owner_users() $$, '42501', null, 'app users cannot call it');
reset role;

select * from finish();
rollback;
