-- Page brands get a secondary colour (decorative accents, so any colour), and the reading page
-- now gets the whole brand row, so future brand columns reach it without changing this function.

alter table public.page_brands
  add column secondary_color text check (secondary_color ~ '^#[0-9A-F]{6}$');

comment on column public.page_brands.color is 'Primary colour: the page header. Readable behind white text.';
comment on column public.page_brands.secondary_color is 'Secondary colour: decorative accents only, never text.';

create or replace function public.open_safe_send(p_token_hash text)
returns table (
  recipient_id uuid,
  recipient_email text,
  message_id uuid,
  subject text,
  sender_name text,
  sender_email text,
  sent_at timestamptz,
  expires_at timestamptz,
  withdrawn_at timestamptz,
  content_deleted_at timestamptz,
  storage_path text,
  brand jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.safe_send_recipients;
  m public.safe_send_messages;
  e public.emails;
  v_withdrawn timestamptz;
begin
  select * into r from public.safe_send_recipients where token_hash = p_token_hash;
  if not found then
    return;
  end if;
  select * into m from public.safe_send_messages where id = r.message_id;
  select * into e from public.emails where id = m.email_id;
  v_withdrawn := coalesce(m.withdrawn_at, r.withdrawn_at);

  if v_withdrawn is null and m.content_deleted_at is null and m.expires_at > now() then
    update public.safe_send_recipients
    set open_count = open_count + 1,
        first_opened_at = coalesce(first_opened_at, now()),
        last_opened_at = now()
    where id = r.id;
    if r.first_opened_at is null then
      insert into public.activity_log (user_id, email_id, action, recipient_email)
      values (m.user_id, m.email_id, 'opened', r.recipient_email);
    end if;
  end if;

  return query
  select r.id, r.recipient_email, m.id, e.subject,
    (select p.display_name from public.profiles p where p.user_id = m.user_id),
    coalesce(
      (select a.email from public.connected_accounts a where a.id = e.account_id),
      (select u.email::text from auth.users u where u.id = m.user_id)
    ),
    e.sent_at, m.expires_at, v_withdrawn, m.content_deleted_at, m.storage_path,
    (select to_jsonb(b) - 'user_id' - 'created_at' - 'updated_at'
      from public.page_brands b where b.user_id = m.user_id);
end;
$$;

revoke all on function public.open_safe_send(text) from public, anon, authenticated;
grant execute on function public.open_safe_send(text) to service_role;
