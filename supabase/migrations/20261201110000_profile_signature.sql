-- Email signature: plain text, set once in Settings. Compose adds it under the message (each email
-- can leave it off); the Safe Send page shows it as the letter's sign-off.

alter table public.profiles
  add column signature text check (char_length(signature) <= 1000);

grant update (signature) on table public.profiles to authenticated;

-- The reading page also gets the sender's current signature, to lift it out of the body into the
-- sign-off. One more column, so the function is dropped and made again (same body otherwise).
drop function public.open_safe_send(text);

create function public.open_safe_send(p_token_hash text)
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
  brand jsonb,
  sender_signature text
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
      from public.page_brands b where b.user_id = m.user_id),
    (select p.signature from public.profiles p where p.user_id = m.user_id);
end;
$$;

revoke all on function public.open_safe_send(text) from public, anon, authenticated;
grant execute on function public.open_safe_send(text) to service_role;
