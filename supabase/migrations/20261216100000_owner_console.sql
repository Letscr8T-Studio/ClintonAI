-- Founders console, second version (docs/decisions.md, 2026-12-16): analytics, a per-person page,
-- revenue and an activity feed. Counts, dates and kinds only: never email text, subjects or
-- recipients (trust rule 6). Every function is for the service role; the console checks the
-- founder is an admin with MFA first.

-- Where an email was written: the web app's Compose or Gmail, through the Chrome extension.
alter table public.emails
  add column via text not null default 'web' check (via in ('web', 'extension'));

-- When the Chrome extension last asked who is signed in (GET /api/me, at most hourly). Server only.
alter table public.profiles add column extension_seen_at timestamptz;
revoke update (extension_seen_at) on public.profiles from authenticated;

comment on column public.emails.via is 'web (Compose on tryclinton.com) or extension (Gmail, through the Chrome extension).';
comment on column public.profiles.extension_seen_at is 'Last time the Chrome extension was used while signed in (hourly). Server only.';

-- One person, more detail than before: extension use, Gmail connect date, and send options.
drop function public.owner_users();

create function public.owner_users()
returns table (
  user_id uuid, email text, name text, signed_up_at timestamptz, last_sign_in_at timestamptz,
  onboarded_at timestamptz, gmail text, gmail_status text, gmail_connected_at timestamptz,
  emails_sent integer, emails_cancelled integer, emails_failed integer, emails_waiting integer,
  safe_sends integer, withdrawn integer, scheduled integer, tracked integer, via_extension integer,
  checks_run integer, mistakes_caught integer, first_sent_at timestamptz, last_sent_at timestamptz,
  last_check_at timestamptz, extension_seen_at timestamptz, has_brand boolean, has_signature boolean,
  plan text, plan_until timestamptz, plan_note text, billing_plan text, billing_status text,
  billing_period_end timestamptz, billing_cancel_at_period_end boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id, u.email::text, p.display_name, u.created_at, u.last_sign_in_at, p.onboarded_at,
    a.email, a.status::text, a.created_at,
    coalesce(e.sent, 0), coalesce(e.cancelled, 0), coalesce(e.failed, 0), coalesce(e.waiting, 0),
    coalesce(e.safe_sends, 0), coalesce(s.withdrawn, 0), coalesce(e.scheduled, 0),
    coalesce(e.tracked, 0), coalesce(e.via_extension, 0),
    coalesce(c.checks, 0), coalesce(e.caught, 0), e.first_sent, e.last_sent, c.last_check,
    p.extension_seen_at,
    exists (select 1 from public.page_brands b where b.user_id = u.id),
    coalesce(p.signature is not null and p.signature <> '', false),
    coalesce(p.plan, 'free'), p.plan_until, p.plan_note,
    p.billing_plan, p.billing_status, p.billing_period_end,
    coalesce(p.billing_cancel_at_period_end, false)
  from auth.users u
  left join public.profiles p on p.user_id = u.id
  left join lateral (
    select ca.email, ca.status, ca.created_at from public.connected_accounts ca
    where ca.user_id = u.id
    order by (ca.status = 'active') desc, ca.created_at desc
    limit 1
  ) a on true
  left join lateral (
    select
      count(*) filter (where em.status = 'sent')::int as sent,
      count(*) filter (where em.status = 'cancelled')::int as cancelled,
      count(*) filter (where em.status = 'failed')::int as failed,
      count(*) filter (where em.status in ('held', 'sending'))::int as waiting,
      count(*) filter (where em.status = 'sent' and em.safe_send)::int as safe_sends,
      count(*) filter (where em.status = 'sent' and em.scheduled)::int as scheduled,
      count(*) filter (where em.status = 'sent' and em.track_opens)::int as tracked,
      count(*) filter (where em.status = 'sent' and em.via = 'extension')::int as via_extension,
      sum(em.findings_count)::int as caught,
      min(em.sent_at) as first_sent,
      max(em.sent_at) as last_sent
    from public.emails em where em.user_id = u.id
  ) e on true
  left join lateral (
    select count(*)::int as withdrawn from public.safe_send_messages m
    where m.user_id = u.id and m.withdrawn_at is not null
  ) s on true
  left join lateral (
    select count(*)::int as checks, max(ev.created_at) as last_check
    from public.ai_check_events ev where ev.user_id = u.id
  ) c on true
  order by u.created_at desc;
$$;

-- Each Lagos day from p_since: sign-ups, Gmail connects, sending, checks and active people.
create function public.owner_daily(p_since timestamptz)
returns table (
  day date, signups integer, gmail_connected integer, emails_sent integer, safe_sends integer,
  via_extension integer, cancelled integer, withdrawn integer, checks integer, active_users integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with
  lagos as (select (p_since at time zone 'Africa/Lagos')::date as first_day),
  days as (
    select generate_series((select first_day from lagos), (now() at time zone 'Africa/Lagos')::date, interval '1 day')::date as day
  ),
  su as (
    select (created_at at time zone 'Africa/Lagos')::date as day, count(*)::int as n
    from auth.users where created_at >= p_since group by 1
  ),
  gm as (
    select (first_at at time zone 'Africa/Lagos')::date as day, count(*)::int as n
    from (select user_id, min(created_at) as first_at from public.connected_accounts group by user_id) f
    where first_at >= p_since group by 1
  ),
  em as (
    select (sent_at at time zone 'Africa/Lagos')::date as day, count(*)::int as sent,
      count(*) filter (where safe_send)::int as safe, count(*) filter (where via = 'extension')::int as ext
    from public.emails where status = 'sent' and sent_at >= p_since group by 1
  ),
  ca as (
    select (updated_at at time zone 'Africa/Lagos')::date as day, count(*)::int as n
    from public.emails where status = 'cancelled' and updated_at >= p_since group by 1
  ),
  wd as (
    select (withdrawn_at at time zone 'Africa/Lagos')::date as day, count(*)::int as n
    from public.safe_send_messages where withdrawn_at >= p_since group by 1
  ),
  ch as (
    select (created_at at time zone 'Africa/Lagos')::date as day, count(*)::int as n
    from public.ai_check_events where created_at >= p_since group by 1
  ),
  act as (
    select day, count(distinct user_id)::int as n from (
      select (created_at at time zone 'Africa/Lagos')::date as day, user_id from public.emails where created_at >= p_since
      union all
      select (created_at at time zone 'Africa/Lagos')::date, user_id from public.ai_check_events where created_at >= p_since
    ) x group by 1
  )
  select d.day, coalesce(su.n, 0), coalesce(gm.n, 0), coalesce(em.sent, 0), coalesce(em.safe, 0),
    coalesce(em.ext, 0), coalesce(ca.n, 0), coalesce(wd.n, 0), coalesce(ch.n, 0), coalesce(act.n, 0)
  from days d
  left join su using (day) left join gm using (day) left join em using (day) left join ca using (day)
  left join wd using (day) left join ch using (day) left join act using (day)
  order by d.day;
$$;

-- The Monday (Lagos) of every week each person wrote or checked an email: for weekly retention.
create function public.owner_active_weeks()
returns table (user_id uuid, week date)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct user_id, date_trunc('week', created_at at time zone 'Africa/Lagos')::date
  from (
    select user_id, created_at from public.emails
    union all
    select user_id, created_at from public.ai_check_events
  ) x;
$$;

-- The latest things that happened, newest first. Kinds and dates only: no recipient, no subject.
create function public.owner_recent(p_limit integer)
returns table (at timestamptz, user_id uuid, email text, name text, kind text, safe_send boolean, via text)
language sql
stable
security definer
set search_path = ''
as $$
  select x.at, x.user_id, u.email::text, p.display_name, x.kind, x.safe_send, x.via
  from (
    (select created_at as at, id as user_id, 'signed_up' as kind, null::boolean as safe_send, null::text as via
      from auth.users order by created_at desc limit p_limit)
    union all
    (select onboarded_at, user_id, 'finished_tour', null, null
      from public.profiles where onboarded_at is not null order by onboarded_at desc limit p_limit)
    union all
    (select created_at, user_id, 'connected_gmail', null, null
      from public.connected_accounts order by created_at desc limit p_limit)
    union all
    (select l.created_at, l.user_id, l.action::text, e.safe_send, e.via
      from public.activity_log l left join public.emails e on e.id = l.email_id
      where l.action in ('sent', 'cancelled', 'withdrawn', 'failed')
      order by l.created_at desc limit p_limit)
  ) x
  join auth.users u on u.id = x.user_id
  left join public.profiles p on p.user_id = x.user_id
  order by x.at desc
  limit p_limit;
$$;

-- This month's counted uses per (hashed) account and kind: who is near or at a Free limit.
create function public.owner_usage(p_period date)
returns table (account_key text, kind text, used integer)
language sql
stable
security definer
set search_path = ''
as $$
  select account_key, kind, count(*)::int from public.usage_events
  where period = p_period group by 1, 2;
$$;

revoke all on function public.owner_users() from public, anon, authenticated;
revoke all on function public.owner_daily(timestamptz) from public, anon, authenticated;
revoke all on function public.owner_active_weeks() from public, anon, authenticated;
revoke all on function public.owner_recent(integer) from public, anon, authenticated;
revoke all on function public.owner_usage(date) from public, anon, authenticated;
grant execute on function public.owner_users() to service_role;
grant execute on function public.owner_daily(timestamptz) to service_role;
grant execute on function public.owner_active_weeks() to service_role;
grant execute on function public.owner_recent(integer) to service_role;
grant execute on function public.owner_usage(date) to service_role;
