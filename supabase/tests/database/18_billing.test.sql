-- Billing: the console sees who pays, webhook events are recorded once, and users can't touch any of it.
begin;
select plan(5);

insert into auth.users (id, email) values ('44444444-4444-4444-4444-444444444444', 'dan@example.com');
update public.profiles
  set bachs_customer_id = 'cust_dan', billing_plan = 'pro', billing_status = 'active',
      billing_period_end = '2027-01-14'
  where user_id = '44444444-4444-4444-4444-444444444444';

select results_eq(
  $$ select billing_plan, billing_status from public.owner_users() where email = 'dan@example.com' $$,
  $$ values ('pro'::text, 'active'::text) $$,
  'the console sees the paid plan and its status'
);
insert into public.billing_events (id, type) values ('evt_1', 'customer.subscription.created');
select throws_ok(
  $$ insert into public.billing_events (id, type) values ('evt_1', 'customer.subscription.created') $$,
  '23505', null, 'an event is recorded once'
);

set local role authenticated;
select throws_ok($$ update public.profiles set billing_status = 'active' $$, '42501', null, 'users cannot mark themselves paid');
select throws_ok($$ update public.profiles set bachs_customer_id = 'cust_x' $$, '42501', null, 'users cannot change their Bachs customer');
select throws_ok($$ select * from public.billing_events $$, '42501', null, 'users cannot read webhook events');

select * from finish();
rollback;
