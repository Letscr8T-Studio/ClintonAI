-- Usage limits: counted up to the limit, repeats are free, accounts and kinds are separate, and
-- neither the counters nor the plan can be touched from the browser.
begin;
select plan(9);

select results_eq(
  $$ select allowed, used from public.usage_take(repeat('a', 64), 'safe_send', repeat('1', 64), 2) $$,
  $$ values (true, 1) $$,
  'the first use is allowed and counted'
);
select results_eq(
  $$ select allowed, used from public.usage_take(repeat('a', 64), 'safe_send', repeat('1', 64), 2) $$,
  $$ values (true, 1) $$,
  'the same ref again is free'
);
select results_eq(
  $$ select allowed, used from public.usage_take(repeat('a', 64), 'safe_send', repeat('2', 64), 2) $$,
  $$ values (true, 2) $$,
  'a new ref counts'
);
select results_eq(
  $$ select allowed, used from public.usage_take(repeat('a', 64), 'safe_send', repeat('3', 64), 2) $$,
  $$ values (false, 2) $$,
  'over the limit is refused and not counted'
);
select results_eq(
  $$ select allowed, used from public.usage_take(repeat('a', 64), 'rewrite', repeat('3', 64), 2) $$,
  $$ values (true, 1) $$,
  'kinds are counted separately'
);
select results_eq(
  $$ select allowed, used from public.usage_take(repeat('b', 64), 'safe_send', repeat('3', 64), 2) $$,
  $$ values (true, 1) $$,
  'accounts are counted separately'
);
select results_eq(
  $$ select kind, used from public.usage_summary(repeat('a', 64)) order by kind $$,
  $$ values ('rewrite'::text, 1), ('safe_send'::text, 2) $$,
  'the summary has this month''s counts'
);

set local role authenticated;
select throws_ok(
  $$ select * from public.usage_take(repeat('a', 64), 'safe_send', repeat('4', 64), 99) $$,
  '42501', null, 'users cannot count usage themselves'
);
select throws_ok(
  $$ update public.profiles set plan = 'pro' $$,
  '42501', null, 'users cannot change their own plan'
);

select * from finish();
rollback;
