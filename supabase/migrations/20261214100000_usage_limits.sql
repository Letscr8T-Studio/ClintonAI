-- Plans and monthly usage limits (docs/decisions.md, 2026-12-14).
--
-- Every profile has a plan. Users can read it but never change it: there is no column grant, so
-- only the server (service role, later the billing webhook) sets it.
--
-- usage_events holds one row per counted use: a Safe Send email, a checked email or a rewrite.
-- Rows carry no email text and no address: account_key is a SHA-256 of the sign-in email made by
-- the server (so deleting and re-creating an account doesn't reset the month), and ref is a
-- SHA-256 that makes repeats free (the same draft checked again is still one checked email).

alter table public.profiles
  add column plan text not null default 'free' check (plan in ('free', 'pro', 'business'));

comment on column public.profiles.plan is 'free | pro | business. Set by the server only (billing).';

create table public.usage_events (
  account_key text not null check (char_length(account_key) = 64),
  period date not null,
  kind text not null check (kind in ('safe_send', 'check', 'rewrite')),
  ref text not null check (char_length(ref) = 64),
  created_at timestamptz not null default now(),
  primary key (account_key, period, kind, ref)
);

comment on table public.usage_events is 'Monthly usage, one row per counted use. Hashes only; months older than the last are deleted daily.';

alter table public.usage_events enable row level security;
revoke all on table public.usage_events from anon, authenticated;

-- Counts one use if the account is under its limit this month, in one locked step, so parallel
-- requests can't slip past the limit. A ref already counted this month is free and always allowed.
-- Returns whether it's allowed and how many are used now.
create or replace function public.usage_take(p_account_key text, p_kind text, p_ref text, p_limit integer)
returns table (allowed boolean, used integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_period date := date_trunc('month', now() at time zone 'utc')::date;
  v_used integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_account_key || ':' || p_kind, 0));

  select count(*)::integer into v_used
  from public.usage_events
  where account_key = p_account_key and period = v_period and kind = p_kind;

  if exists (
    select 1 from public.usage_events
    where account_key = p_account_key and period = v_period and kind = p_kind and ref = p_ref
  ) then
    return query select true, v_used;
    return;
  end if;

  if v_used >= p_limit then
    return query select false, v_used;
    return;
  end if;

  insert into public.usage_events (account_key, period, kind, ref) values (p_account_key, v_period, p_kind, p_ref);
  return query select true, v_used + 1;
end;
$$;

-- This month's counts for one account, for "2 of 3 used" in Settings.
create or replace function public.usage_summary(p_account_key text)
returns table (kind text, used integer)
language sql
stable
security definer
set search_path = ''
as $$
  select e.kind, count(*)::integer
  from public.usage_events e
  where e.account_key = p_account_key and e.period = date_trunc('month', now() at time zone 'utc')::date
  group by e.kind;
$$;

revoke all on function public.usage_take(text, text, text, integer) from public, anon, authenticated;
revoke all on function public.usage_summary(text) from public, anon, authenticated;
grant execute on function public.usage_take(text, text, text, integer) to service_role;
grant execute on function public.usage_summary(text) to service_role;

-- Keep this month and last month (for the founders console); delete the rest daily.
select cron.schedule(
  'clinton-usage-cleanup',
  '23 3 * * *',
  $$delete from public.usage_events where period < (date_trunc('month', now() at time zone 'utc') - interval '1 month')::date$$
);
