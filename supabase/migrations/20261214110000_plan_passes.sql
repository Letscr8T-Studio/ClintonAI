-- Pro passes: founders can put anyone on Pro or Business from the console, for a set time or with
-- no end date (team members, early supporters, partners). plan_until = when the pass ends (null =
-- no end); after it, the server treats the account as Free. plan_note says why ("Team member").
-- Like plan, both are set by the server only: users have no grant on them.

alter table public.profiles
  add column plan_until timestamptz,
  add column plan_note text check (char_length(plan_note) <= 120);

comment on column public.profiles.plan_until is 'When a given plan ends (null: no end). Server only.';
comment on column public.profiles.plan_note is 'Why the plan was given, for the founders console. Server only.';

-- The founders console's user list now shows each person's plan. Its columns change, so it is
-- dropped and created again (same body as 20261201120000_owner_users.sql, plus the plan).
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
  plan_note text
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
    p.plan_note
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
