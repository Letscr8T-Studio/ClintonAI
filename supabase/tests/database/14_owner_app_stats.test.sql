-- Founders console → Overview: sending per day and app-wide totals. Counts only, server only.
begin;
select plan(5);

insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'ada@example.com');
insert into public.connected_accounts (id, user_id, provider, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'google', 'ada@gmail.com');
insert into public.emails (id, user_id, account_id, subject, to_recipients, send_at, status, sent_at, safe_send) values
  ('eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'A', '["a@x.co"]', '2030-01-02 10:00+00', 'sent', '2030-01-02 10:00+00', true),
  ('eeeeeeee-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'B', '["a@x.co"]', '2030-01-02 23:30+00', 'sent', '2030-01-02 23:30+00', false);

select results_eq(
  $$ select day, emails_sent, safe_sends from public.owner_sent_daily('2030-01-01') $$,
  $$ values ('2030-01-02'::date, 1, 1), ('2030-01-03'::date, 1, 0) $$,
  'emails sent per Lagos day (23:30 UTC is the next day in Lagos)'
);

select * from public.create_safe_send(
  'eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'ada/m.bin', 'k',
  jsonb_build_array(
    jsonb_build_object('email', 'kemi@client.co', 'token_hash', repeat('a', 64)),
    jsonb_build_object('email', 'tunde@client.co', 'token_hash', repeat('b', 64))
  ));
-- Open one of the two links.
select * from public.open_safe_send(repeat('a', 64));
insert into public.ai_check_events (user_id, finding_types, accepted, dismissed) values
  ('11111111-1111-1111-1111-111111111111', '{greeting_mismatch,attachment_missing}', 1, 1),
  ('11111111-1111-1111-1111-111111111111', '{}', 0, 0);

create temporary table s as select * from public.owner_app_stats();
select ok((select safe_send_people >= 2 and safe_send_opened >= 1 from s), 'counts Safe Send people and opens');
select ok((select checks_run >= 2 and checks_flagging >= 1 from s), 'counts checks, and those that flagged something');
select ok((select findings_flagged >= 2 and findings_fixed >= 1 and findings_dismissed >= 1 from s), 'counts findings, fixed and dismissed');

set local role authenticated;
select throws_ok($$ select * from public.owner_app_stats() $$, '42501', null, 'app users cannot call it');
reset role;

select * from finish();
rollback;
