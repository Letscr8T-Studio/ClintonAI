-- Safe Send page brands: the reading page gets the sender's brand; users read only their own;
-- only the server writes; bad values are refused by the database too.
begin;
select plan(13);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ada@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com');
insert into public.emails (id, user_id, subject, to_recipients, send_at, status, sent_at, safe_send) values
  ('eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Proposal',
   '["kemi@client.co"]', now(), 'sent', now(), true);
select * from public.create_safe_send(
  'eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'ada/msg.bin', 'k',
  jsonb_build_array(jsonb_build_object('email', 'kemi@client.co', 'token_hash', repeat('a', 64))));

select is((select brand from public.open_safe_send(repeat('a', 64))), null, 'no brand set: the page uses the default');
select is((select sender_signature from public.open_safe_send(repeat('a', 64))), null, 'no signature set');
update public.profiles set signature = E'Ada Obi
Founder' where user_id = '11111111-1111-1111-1111-111111111111';
select is(
  (select sender_signature from public.open_safe_send(repeat('a', 64))), E'Ada Obi
Founder',
  'the page gets the sender''s signature for the sign-off'
);

insert into public.page_brands (user_id, name, tagline, website, color, logo_path) values
  ('11111111-1111-1111-1111-111111111111', 'Acme Studio', 'Design', 'https://acme.com', '#0F766E',
   '0b1e1c1e-1111-4111-8111-111111111111.png');
select is(
  (select brand from public.open_safe_send(repeat('a', 64))),
  '{"name":"Acme Studio","tagline":"Design","website":"https://acme.com","color":"#0F766E","secondary_color":null,"logo_path":"0b1e1c1e-1111-4111-8111-111111111111.png"}'::jsonb,
  'the page gets the sender''s whole brand, without ids or timestamps'
);

select throws_ok(
  $$ update public.page_brands set website = 'javascript:alert(1)' $$, '23514', null, 'only https websites'
);
select throws_ok($$ update public.page_brands set color = 'red' $$, '23514', null, 'only #RRGGBB colours');
select throws_ok(
  $$ update public.page_brands set secondary_color = '#d4a017' $$, '23514', null, 'secondary colours are #RRGGBB too'
);
select throws_ok(
  $$ update public.page_brands set logo_path = '../other/x.svg' $$, '23514', null, 'only our own logo file names'
);

-- Act as Ben: he sees nothing of Ada's, and can't write brands at all.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is_empty($$ select * from public.page_brands $$, 'users cannot read someone else''s brand');
select throws_ok(
  $$ insert into public.page_brands (user_id, name) values ('22222222-2222-2222-2222-222222222222', 'PayPal') $$,
  '42501', null, 'users cannot write brands directly'
);

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is((select name from public.page_brands), 'Acme Studio', 'users can read their own brand');
select lives_ok(
  $$ update public.profiles set signature = 'Ada' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  'users can change their own signature'
);
reset role;

delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is_empty($$ select * from public.page_brands $$, 'deleting an account deletes its brand');

select * from finish();
rollback;
