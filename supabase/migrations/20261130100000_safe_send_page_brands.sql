-- Safe Send page branding: a business sets how the private reading page looks (logo, name,
-- tagline, website, accent colour). The page always keeps the sender's real address, the
-- "Private message" badge and the Clinton AI footer, whatever the brand says (trust rule 5).

create table public.page_brands (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text check (char_length(name) between 1 and 60),
  tagline text check (char_length(tagline) between 1 and 120),
  website text check (char_length(website) <= 200 and website ~ '^https://[^\s<>"]+$'),
  -- Validated for contrast with white by the server (lib/brand.ts); here only the shape.
  color text check (color ~ '^#[0-9A-F]{6}$'),
  -- A file in the brand-logos bucket: random name, sniffed type. Served by /api/brand/logo/<file>.
  logo_path text check (logo_path ~ '^[0-9a-f-]{36}\.(png|jpg|webp)$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.page_brands is 'How a user''s Safe Send reading page looks. Written by the server only.';

create trigger page_brands_set_updated_at
  before update on public.page_brands
  for each row execute function public.set_updated_at();

-- Users read their own brand (Settings); all writes go through validated server code.
alter table public.page_brands enable row level security;
revoke all on table public.page_brands from anon, authenticated;
grant select on table public.page_brands to authenticated;

create policy "page_brands: read own" on public.page_brands
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Logos: private bucket (served through our own route, so the CSP stays 'self'). No SVG: it can
-- carry script. 1 MB is plenty for a logo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand-logos', 'brand-logos', false, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- The reading page now also gets the sender's brand. Same body as before, plus one column.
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
    (select jsonb_build_object(
        'name', b.name, 'tagline', b.tagline, 'website', b.website,
        'color', b.color, 'logoPath', b.logo_path)
      from public.page_brands b where b.user_id = m.user_id);
end;
$$;

revoke all on function public.open_safe_send(text) from public, anon, authenticated;
grant execute on function public.open_safe_send(text) to service_role;
