-- Emails that couldn't be sent keep their encrypted text (7 days) so they can be tried again,
-- edited or discarded; sent and cancelled still wipe it at once.
begin;
select plan(7);

insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'ada@example.com');
insert into public.connected_accounts (id, user_id, provider, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'google', 'ada@gmail.com');
insert into public.emails (id, user_id, account_id, subject, to_recipients, send_at, body_encrypted) values
  ('eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-0000-0000-0000-000000000001', 'Invoice', '["kemi@client.co"]', now(), 'cipher');

update public.emails set status = 'sending' where id = 'eeeeeeee-0000-0000-0000-000000000001';
update public.emails set status = 'failed', failure_reason = 'no account' where id = 'eeeeeeee-0000-0000-0000-000000000001';
select is(
  (select body_encrypted from public.emails where id = 'eeeeeeee-0000-0000-0000-000000000001'), 'cipher',
  'a failed email keeps its encrypted text'
);

select lives_ok(
  $$ update public.emails set status = 'held', send_at = now(), failure_reason = null
     where id = 'eeeeeeee-0000-0000-0000-000000000001' $$,
  'Try again: failed -> held'
);
update public.emails set status = 'sending' where id = 'eeeeeeee-0000-0000-0000-000000000001';
update public.emails set status = 'failed' where id = 'eeeeeeee-0000-0000-0000-000000000001';

select lives_ok(
  $$ update public.emails set status = 'cancelled' where id = 'eeeeeeee-0000-0000-0000-000000000001' $$,
  'Edit or Discard: failed -> cancelled'
);
select is(
  (select body_encrypted from public.emails where id = 'eeeeeeee-0000-0000-0000-000000000001'), null,
  'discarding wipes the text'
);

-- A failed email whose text is already gone can't be sent again.
insert into public.emails (id, user_id, account_id, subject, to_recipients, send_at, body_encrypted) values
  ('eeeeeeee-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-0000-0000-0000-000000000001', 'Old', '["kemi@client.co"]', now(), 'cipher');
update public.emails set status = 'sending' where id = 'eeeeeeee-0000-0000-0000-000000000002';
update public.emails set status = 'failed' where id = 'eeeeeeee-0000-0000-0000-000000000002';
update public.emails set body_encrypted = null where id = 'eeeeeeee-0000-0000-0000-000000000002';
select throws_ok(
  $$ update public.emails set status = 'held' where id = 'eeeeeeee-0000-0000-0000-000000000002' $$,
  '23514', null, 'no Try again once the text is deleted'
);
select throws_ok(
  $$ update public.emails set body_encrypted = 'other' where id = 'eeeeeeee-0000-0000-0000-000000000002' $$,
  '23514', null, 'a failed email''s text can''t be replaced'
);

select isnt_empty(
  $$ select 1 from cron.job where jobname = 'clinton-failed-email-cleanup' $$,
  'a daily job deletes the text of failed emails after 7 days'
);

select * from finish();
rollback;
