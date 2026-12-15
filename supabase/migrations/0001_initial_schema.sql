-- WeAlmostHere Initial Schema, RLS Policies, Realtime Publication, and Atomic RPCs

create extension if not exists pgcrypto;

-- 1. Guests
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  phone_normalized text not null unique,
  invite_token text not null unique,
  group_label text null,
  quota_limit integer not null default 5 check (quota_limit >= 0),
  quota_used integer not null default 0 check (quota_used >= 0 and quota_used <= quota_limit),
  rsvp_status text not null default 'pending' check (rsvp_status in ('pending', 'hadir', 'tidak_hadir')),
  attending_count integer not null default 0 check (attending_count >= 0 and attending_count <= 20),
  wa_status text not null default 'pending' check (wa_status in ('pending', 'sent', 'failed')),
  wa_sent_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_guests_invite_token on public.guests (invite_token);
create index if not exists idx_guests_wa_status on public.guests (wa_status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_guests_updated_at on public.guests;
create trigger trg_guests_updated_at
before update on public.guests
for each row execute function public.set_updated_at();

-- 2. Dispocam Photos
create table if not exists public.dispocam_photos (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  uploader_name text not null,
  cloudinary_public_id text not null unique,
  secure_url text not null,
  bytes integer not null check (bytes > 0 and bytes <= 1048576),
  caption text null check (caption is null or char_length(caption) <= 140),
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_dispocam_photos_visible_created
  on public.dispocam_photos (is_visible, created_at desc);
create index if not exists idx_dispocam_photos_guest_id
  on public.dispocam_photos (guest_id);

-- 3. Guest Wishes & RSVP snapshot
create table if not exists public.guest_wishes (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  author_name text not null,
  message text not null check (char_length(trim(message)) between 1 and 500),
  rsvp_status text not null check (rsvp_status in ('hadir', 'tidak_hadir')),
  attending_count integer not null default 0 check (attending_count >= 0 and attending_count <= 20),
  created_at timestamptz not null default now()
);

create index if not exists idx_guest_wishes_created_at
  on public.guest_wishes (created_at desc);

-- 4. WhatsApp Dispatch Logs
create table if not exists public.dispatch_logs (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  provider text not null,
  status text not null check (status in ('sent', 'failed', 'dry_run')),
  external_message_id text null,
  error_message text null,
  attempted_at timestamptz not null default now()
);

-- 5. Row Level Security
alter table public.guests enable row level security;
alter table public.dispocam_photos enable row level security;
alter table public.guest_wishes enable row level security;
alter table public.dispatch_logs enable row level security;

drop policy if exists "Public can read visible dispocam photos" on public.dispocam_photos;
create policy "Public can read visible dispocam photos"
  on public.dispocam_photos
  for select
  to anon, authenticated
  using (is_visible = true);

drop policy if exists "Public can read guest wishes" on public.guest_wishes;
create policy "Public can read guest wishes"
  on public.guest_wishes
  for select
  to anon, authenticated
  using (true);

-- 6. Atomic Dispocam Photo Registration RPC
create or replace function public.record_dispocam_photo(
  p_invite_token text,
  p_cloudinary_public_id text,
  p_secure_url text,
  p_bytes integer,
  p_caption text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest public.guests%rowtype;
  v_photo public.dispocam_photos%rowtype;
  v_clean_caption text;
begin
  select *
  into v_guest
  from public.guests
  where invite_token = p_invite_token
  for update;

  if not found then
    raise exception 'INVALID_TOKEN' using errcode = 'P0002';
  end if;

  if v_guest.quota_used >= v_guest.quota_limit then
    raise exception 'QUOTA_EXHAUSTED' using errcode = 'P0001';
  end if;

  v_clean_caption := nullif(trim(coalesce(p_caption, '')), '');

  update public.guests
  set quota_used = quota_used + 1
  where id = v_guest.id
  returning * into v_guest;

  insert into public.dispocam_photos (
    guest_id,
    uploader_name,
    cloudinary_public_id,
    secure_url,
    bytes,
    caption,
    is_visible
  )
  values (
    v_guest.id,
    v_guest.display_name,
    p_cloudinary_public_id,
    p_secure_url,
    p_bytes,
    v_clean_caption,
    true
  )
  returning * into v_photo;

  return jsonb_build_object(
    'photo', jsonb_build_object(
      'id', v_photo.id,
      'uploaderName', v_photo.uploader_name,
      'secureUrl', v_photo.secure_url,
      'caption', v_photo.caption,
      'createdAt', v_photo.created_at
    ),
    'quota', jsonb_build_object(
      'limit', v_guest.quota_limit,
      'used', v_guest.quota_used,
      'remaining', greatest(0, v_guest.quota_limit - v_guest.quota_used)
    )
  );
end;
$$;

-- 7. Atomic Wish + RSVP RPC
create or replace function public.submit_guest_wish(
  p_invite_token text,
  p_message text,
  p_rsvp_status text,
  p_attending_count integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest public.guests%rowtype;
  v_wish public.guest_wishes%rowtype;
  v_count integer;
begin
  select *
  into v_guest
  from public.guests
  where invite_token = p_invite_token
  for update;

  if not found then
    raise exception 'INVALID_TOKEN' using errcode = 'P0002';
  end if;

  if p_rsvp_status = 'hadir' then
    v_count := greatest(1, least(20, coalesce(p_attending_count, 1)));
  else
    v_count := 0;
  end if;

  update public.guests
  set
    rsvp_status = p_rsvp_status,
    attending_count = v_count
  where id = v_guest.id;

  insert into public.guest_wishes (
    guest_id,
    author_name,
    message,
    rsvp_status,
    attending_count
  )
  values (
    v_guest.id,
    v_guest.display_name,
    trim(p_message),
    p_rsvp_status,
    v_count
  )
  returning * into v_wish;

  return jsonb_build_object(
    'id', v_wish.id,
    'authorName', v_wish.author_name,
    'message', v_wish.message,
    'rsvpStatus', v_wish.rsvp_status,
    'attendingCount', v_wish.attending_count,
    'createdAt', v_wish.created_at
  );
end;
$$;

-- 8. Realtime Publication
alter publication supabase_realtime add table public.dispocam_photos;
alter publication supabase_realtime add table public.guest_wishes;

-- 9. Role Grants (required for newer Supabase projects with restricted default grants)
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on table
  public.guests,
  public.dispocam_photos,
  public.guest_wishes,
  public.dispatch_logs
to service_role;
grant select on table
  public.dispocam_photos,
  public.guest_wishes
to anon, authenticated;
grant execute on function public.record_dispocam_photo(text, text, text, integer, text) to service_role;
grant execute on function public.submit_guest_wish(text, text, text, integer) to service_role;
