-- Feedback from users, and the welcome and nudge emails Clinton AI sends them (docs/decisions.md,
-- 2026-12-16). Server only: users write feedback through POST /api/feedback, never directly.

-- 1. Feedback: what people tell us is broken or missing. Founders read it in the console.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 2000),
  page text check (char_length(page) <= 200),
  via text not null default 'web' check (via in ('web', 'extension')),
  created_at timestamptz not null default now()
);

comment on table public.feedback is 'What users told us from "Send feedback". Server only; read in the founders console.';
create index feedback_created_idx on public.feedback (created_at desc);
alter table public.feedback enable row level security;
revoke all on table public.feedback from anon, authenticated;

-- 2. Welcome and nudge emails: each kind at most once per person, and never after they opt out.
alter table public.profiles add column product_emails boolean not null default true;
comment on column public.profiles.product_emails is 'False once they unsubscribe from welcome and tip emails. Server only.';

create table public.lifecycle_emails (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('welcome', 'nudge_gmail', 'nudge_send')),
  sent_at timestamptz not null default now(),
  primary key (user_id, kind)
);

comment on table public.lifecycle_emails is 'Welcome and nudge emails already sent: each kind once per person. Server only.';
alter table public.lifecycle_emails enable row level security;
revoke all on table public.lifecycle_emails from anon, authenticated;

-- Who is due which email now. Welcome: signed up 5 minutes to 2 days ago. Nudges, a day after the
-- step they're stuck at, for a week: never connected Gmail, or connected but never sent anything.
create function public.lifecycle_due(p_limit integer)
returns table (user_id uuid, email text, name text, kind text)
language sql
stable
security definer
set search_path = ''
as $$
  with people as (
    select u.id, u.email::text as email, p.display_name, u.created_at,
      (select min(ca.created_at) from public.connected_accounts ca where ca.user_id = u.id) as gmail_at,
      exists (select 1 from public.connected_accounts ca where ca.user_id = u.id and ca.status = 'active') as gmail_ok,
      exists (select 1 from public.emails e where e.user_id = u.id) as wrote
    from auth.users u
    join public.profiles p on p.user_id = u.id
    where p.product_emails and u.email is not null
      and u.created_at > now() - interval '8 days'
  ),
  due as (
    select id, email, display_name, 'welcome' as kind from people
      where created_at between now() - interval '2 days' and now() - interval '5 minutes'
    union all
    select id, email, display_name, 'nudge_gmail' from people
      where gmail_at is null and created_at < now() - interval '1 day'
    union all
    select id, email, display_name, 'nudge_send' from people
      where gmail_ok and not wrote
        and gmail_at between now() - interval '7 days' and now() - interval '1 day'
  )
  select d.id, d.email, d.display_name, d.kind from due d
  where not exists (select 1 from public.lifecycle_emails l where l.user_id = d.id and l.kind = d.kind)
    -- One email a day at most: no nudge on the day the welcome went.
    and not exists (
      select 1 from public.lifecycle_emails l
      where l.user_id = d.id and l.sent_at > now() - interval '20 hours'
    )
  order by case d.kind when 'welcome' then 0 else 1 end
  limit p_limit;
$$;

-- The heartbeat for these emails: every 10 minutes, the same URL and secret as the Smart Delay
-- dispatcher (configure_dispatcher), at /api/cron/lifecycle instead of /api/cron/dispatch.
create function public.invoke_lifecycle()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'clinton_dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'clinton_cron_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_url, '/dispatch$', '/lifecycle'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
end;
$$;

select cron.schedule('clinton-lifecycle', '*/10 * * * *', 'select public.invoke_lifecycle()');

-- The console shows feedback with who sent it.
create function public.owner_feedback(p_limit integer)
returns table (id uuid, at timestamptz, user_id uuid, email text, name text, message text, page text, via text)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.created_at, f.user_id, u.email::text, p.display_name, f.message, f.page, f.via
  from public.feedback f
  join auth.users u on u.id = f.user_id
  left join public.profiles p on p.user_id = f.user_id
  order by f.created_at desc
  limit p_limit;
$$;

revoke all on function public.lifecycle_due(integer) from public, anon, authenticated;
revoke all on function public.invoke_lifecycle() from public, anon, authenticated;
revoke all on function public.owner_feedback(integer) from public, anon, authenticated;
grant execute on function public.lifecycle_due(integer) to service_role;
grant execute on function public.owner_feedback(integer) to service_role;
