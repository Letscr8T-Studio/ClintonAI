-- Founders console v2: per-day numbers, weekly activity, the activity feed and this month's usage
-- are for the service role only, and the feed never carries a recipient.
begin;
select plan(9);

insert into auth.users (id, email, created_at) values ('55555555-5555-4555-8555-555555555555', 'eve@example.com', now());
update public.profiles set extension_seen_at = now() where user_id = '55555555-5555-4555-8555-555555555555';

select ok(
  (select sum(signups) >= 1 from public.owner_daily(now() - interval '1 day')),
  'owner_daily counts today''s sign-up'
);
select ok(
  (select extension_seen_at is not null from public.owner_users() where email = 'eve@example.com'),
  'owner_users shows extension use'
);
select ok(
  exists (select 1 from public.owner_recent(10) where kind = 'signed_up' and email = 'eve@example.com'),
  'the feed shows the sign-up'
);
select hasnt_column('public', 'owner_recent', 'recipient_email', 'the feed has no recipient column');
select col_default_is('public', 'emails', 'via', 'web', 'emails are from the web unless the extension says so');

set local role authenticated;
select throws_ok($$ select * from public.owner_daily(now()) $$, '42501', null, 'users cannot read daily numbers');
select throws_ok($$ select * from public.owner_recent(5) $$, '42501', null, 'users cannot read the feed');
select throws_ok($$ select * from public.owner_usage(current_date) $$, '42501', null, 'users cannot read usage');
select throws_ok($$ update public.profiles set extension_seen_at = now() $$, '42501', null, 'users cannot set extension use');

select * from finish();
rollback;
