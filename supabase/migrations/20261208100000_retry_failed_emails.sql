-- Emails that couldn't be sent can be tried again, edited or discarded from the Outbox.
-- Until now a failed email's encrypted body was wiped at once, so nothing could be retried. Now:
--   * failed keeps its encrypted body for 7 days, then a daily job wipes it (trust rule 6:
--     minimal data, short life; it never left, so it's still the user's unsent draft);
--   * failed -> held  is "Try again" (same content, from the account connected now);
--   * failed -> cancelled is "Edit" (the text goes back to Compose once) or "Discard".
-- Everything else is unchanged: sent and cancelled still wipe the body immediately.

create or replace function public.enforce_email_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'held' and (
    new.subject is distinct from old.subject
    or new.to_recipients is distinct from old.to_recipients
    or new.cc_recipients is distinct from old.cc_recipients
    or new.bcc_recipients is distinct from old.bcc_recipients
    or new.safe_send is distinct from old.safe_send
    or new.attachments is distinct from old.attachments
    or new.scheduled is distinct from old.scheduled
    or new.track_opens is distinct from old.track_opens
    or (new.body_encrypted is not null and new.body_encrypted is distinct from old.body_encrypted)
  ) then
    raise exception 'email % can no longer be edited (status %)', old.id, old.status
      using errcode = 'check_violation';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'held' and new.status in ('sending', 'cancelled'))
    or (old.status = 'sending' and new.status in ('sent', 'held', 'failed'))
    -- Try again needs the text; without it there's nothing to send.
    or (old.status = 'failed' and new.status = 'held' and old.body_encrypted is not null)
    or (old.status = 'failed' and new.status = 'cancelled')
  ) then
    raise exception 'invalid email status transition % -> %', old.status, new.status
      using errcode = 'check_violation';
  end if;

  if new.status in ('sent', 'cancelled') then
    new.body_encrypted := null;
  end if;
  return new;
end;
$$;

comment on column public.emails.body_encrypted is
  'AES-GCM ciphertext of the body while held, and for 7 days after a failure (so it can be retried). Wiped on send/cancel. Server-only.';

-- Daily: failed emails nobody retried lose their text after 7 days.
select cron.schedule(
  'clinton-failed-email-cleanup',
  '41 3 * * *',
  $$update public.emails set body_encrypted = null
    where status = 'failed' and body_encrypted is not null and updated_at < now() - interval '7 days'$$
);
