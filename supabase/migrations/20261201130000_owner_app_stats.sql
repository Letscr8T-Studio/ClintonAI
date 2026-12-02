-- Founders console → Overview: how the app is used. Counts only, never email content (trust
-- rule 6). Server (service role) only; the console checks the founder is an admin with MFA first.

-- Emails sent per day (Lagos calendar days, like the rest of the console), from p_since on.
create or replace function public.owner_sent_daily(p_since timestamptz)
returns table (day date, emails_sent integer, safe_sends integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (e.sent_at at time zone 'Africa/Lagos')::date,
    count(*)::int,
    count(*) filter (where e.safe_send)::int
  from public.emails e
  where e.status = 'sent' and e.sent_at >= p_since
  group by 1
  order by 1;
$$;

-- Totals the per-user list can't give: Safe Send reach and opens, and what the AI check flagged.
create or replace function public.owner_app_stats()
returns table (
  safe_send_people integer,
  safe_send_opened integer,
  checks_run integer,
  checks_flagging integer,
  findings_flagged integer,
  findings_fixed integer,
  findings_dismissed integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::int from public.safe_send_recipients),
    (select count(*)::int from public.safe_send_recipients where first_opened_at is not null),
    (select count(*)::int from public.ai_check_events),
    (select count(*)::int from public.ai_check_events where cardinality(finding_types) > 0),
    (select coalesce(sum(cardinality(finding_types)), 0)::int from public.ai_check_events),
    (select coalesce(sum(accepted), 0)::int from public.ai_check_events),
    (select coalesce(sum(dismissed), 0)::int from public.ai_check_events);
$$;

revoke all on function public.owner_sent_daily(timestamptz) from public, anon, authenticated;
revoke all on function public.owner_app_stats() from public, anon, authenticated;
grant execute on function public.owner_sent_daily(timestamptz) to service_role;
grant execute on function public.owner_app_stats() to service_role;
