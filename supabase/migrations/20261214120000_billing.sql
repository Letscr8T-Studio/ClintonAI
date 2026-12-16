-- Paid plans through Bachs (bachs.io), US dollars only (docs/decisions.md, 2026-12-14).
--
-- A paid subscription is kept apart from a founder's pass (plan / plan_until): the server counts
-- the account as paid while billing_status is active, trialing or past_due, and otherwise falls
-- back to the pass, then Free. All columns are server-only: users have no grant on them. No card
-- details are ever stored here; Bachs holds them.

alter table public.profiles
  add column bachs_customer_id text unique check (char_length(bachs_customer_id) <= 64),
  add column billing_plan text check (billing_plan in ('pro', 'business')),
  add column billing_status text check (char_length(billing_status) <= 32),
  add column billing_subscription_id text check (char_length(billing_subscription_id) <= 64),
  add column billing_period_end timestamptz,
  add column billing_cancel_at_period_end boolean not null default false,
  add column billing_updated_at timestamptz;

comment on column public.profiles.bachs_customer_id is 'The Bachs customer for this account (cust_…). Server only.';
comment on column public.profiles.billing_status is 'The Bachs subscription status (active, trialing, past_due, canceled…). Server only.';

-- Webhook deliveries already handled: Bachs delivers at least once, so repeats are skipped.
create table public.billing_events (
  id text primary key check (char_length(id) <= 128),
  type text not null check (char_length(type) <= 128),
  received_at timestamptz not null default now()
);

comment on table public.billing_events is 'Bachs webhook event ids already handled. Server only; deleted after 30 days.';

alter table public.billing_events enable row level security;
revoke all on table public.billing_events from anon, authenticated;

select cron.schedule(
  'clinton-billing-events-cleanup',
  '41 3 * * *',
  $$delete from public.billing_events where received_at < now() - interval '30 days'$$
);

-- The founders console shows who pays. Its columns change, so it is created again.
drop function public.owner_users();

create function public.owner_users()
returns table (
  user_id uuid,
  email text,
  name text,
  signed_up_at timestamptz,
  last_sign_in_at timestamptz,
  onboarded_at timestamptz,
  gmail text,
  gmail_status text,
  emails_sent integer,
  emails_cancelled integer,
  safe_sends integer,
  withdrawn integer,
  checks_run integer,
  mistakes_caught integer,
  first_sent_at timestamptz,
  last_sent_at timestamptz,
  has_brand boolean,
  has_signature boolean,
  plan text,
  plan_until timestamptz,
  plan_note text,
  billing_plan text,
  billing_status text,
  billing_period_end timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.email::text,
    p.display_name,
    u.created_at,
    u.last_sign_in_at,
    p.onboarded_at,
    a.email,
    a.status::text,
    coalesce(e.sent, 0),
    coalesce(e.cancelled, 0),
    coalesce(e.safe_sends, 0),
    coalesce(s.withdrawn, 0),
    coalesce(c.checks, 0),
    coalesce(e.caught, 0),
    e.first_sent,
    e.last_sent,
    exists (select 1 from public.page_brands b where b.user_id = u.id),
    coalesce(p.signature is not null and p.signature <> '', false),
    coalesce(p.plan, 'free'),
    p.plan_until,
    p.plan_note,
    p.billing_plan,
    p.billing_status,
    p.billing_period_end
  from auth.users u
  left join public.profiles p on p.user_id = u.id
  left join lateral (
    select ca.email, ca.status from public.connected_accounts ca
    where ca.user_id = u.id
    order by (ca.status = 'active') desc, ca.created_at desc
    limit 1
  ) a on true
  left join lateral (
    select
      count(*) filter (where em.status = 'sent')::int as sent,
      count(*) filter (where em.status = 'cancelled')::int as cancelled,
      count(*) filter (where em.status = 'sent' and em.safe_send)::int as safe_sends,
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
    select count(*)::int as checks from public.ai_check_events ev where ev.user_id = u.id
  ) c on true
  order by u.created_at desc;
$$;

revoke all on function public.owner_users() from public, anon, authenticated;
grant execute on function public.owner_users() to service_role;
