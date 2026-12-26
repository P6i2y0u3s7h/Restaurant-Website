-- =============================================================================
-- Aurelia Restaurant — Supabase Database Schema, RLS Policies & Storage Setup
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. MENU ITEMS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Breakfast', 'Appetizers', 'Mains', 'Desserts', 'Drinks')),
  description text not null,
  price numeric(8,2) not null check (price >= 0),
  original_price numeric(8,2) check (original_price is null or original_price >= price),
  badge text,
  image_url text not null,
  image_path text,
  dietary_tags text[] not null default '{}',
  pairing_note text,
  is_special boolean not null default false,
  is_featured_dish boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menu_items_category on public.menu_items(category);
create index if not exists idx_menu_items_featured on public.menu_items(is_featured_dish) where is_featured_dish = true;

-- Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- Ensure only one dish is marked is_featured_dish at a time
create or replace function public.ensure_single_featured_dish()
returns trigger
language plpgsql
as $$
begin
  if new.is_featured_dish = true then
    update public.menu_items
      set is_featured_dish = false
      where id <> new.id and is_featured_dish = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_single_featured_dish on public.menu_items;
create trigger trg_single_featured_dish
  after insert or update of is_featured_dish on public.menu_items
  for each row when (new.is_featured_dish = true)
  execute function public.ensure_single_featured_dish();

-- -----------------------------------------------------------------------------
-- 2. RESERVATIONS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  confirmation_code text not null unique,
  name text not null,
  phone text not null,
  email text not null,
  reservation_date date not null,
  reservation_time text not null,
  guests integer not null check (guests between 1 and 16),
  seating text not null default 'Main Dining',
  special_requests text default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservations_date on public.reservations(reservation_date desc);
create index if not exists idx_reservations_status on public.reservations(status);

drop trigger if exists trg_reservations_updated_at on public.reservations;
create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. NEWSLETTER SUBSCRIBERS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
alter table public.menu_items enable row level security;
alter table public.reservations enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Menu Items: Public can read available items; authenticated admins can manage all
drop policy if exists "Public can view available menu items" on public.menu_items;
create policy "Public can view available menu items"
  on public.menu_items for select
  using (is_available = true or auth.role() = 'authenticated');

drop policy if exists "Admins can insert menu items" on public.menu_items;
create policy "Admins can insert menu items"
  on public.menu_items for insert
  to authenticated
  with check (true);

drop policy if exists "Admins can update menu items" on public.menu_items;
create policy "Admins can update menu items"
  on public.menu_items for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins can delete menu items" on public.menu_items;
create policy "Admins can delete menu items"
  on public.menu_items for delete
  to authenticated
  using (true);

-- Reservations: Public can insert new bookings; only authenticated admins can read/update/delete
drop policy if exists "Public can create reservations" on public.reservations;
create policy "Public can create reservations"
  on public.reservations for insert
  to anon, authenticated
  with check (status = 'pending');

drop policy if exists "Admins can view reservations" on public.reservations;
create policy "Admins can view reservations"
  on public.reservations for select
  to authenticated
  using (true);

drop policy if exists "Admins can update reservations" on public.reservations;
create policy "Admins can update reservations"
  on public.reservations for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admins can delete reservations" on public.reservations;
create policy "Admins can delete reservations"
  on public.reservations for delete
  to authenticated
  using (true);

-- Newsletter: Public can subscribe; only authenticated admins can read/delete
drop policy if exists "Public can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Public can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Admins can view newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins can view newsletter subscribers"
  on public.newsletter_subscribers for select
  to authenticated
  using (true);

drop policy if exists "Admins can delete newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins can delete newsletter subscribers"
  on public.newsletter_subscribers for delete
  to authenticated
  using (true);

-- -----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET & POLICIES
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'restaurant-images',
  'restaurant-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read restaurant images" on storage.objects;
create policy "Public can read restaurant images"
  on storage.objects for select
  using (bucket_id = 'restaurant-images');

drop policy if exists "Admins can upload restaurant images" on storage.objects;
create policy "Admins can upload restaurant images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'restaurant-images');

drop policy if exists "Admins can update restaurant images" on storage.objects;
create policy "Admins can update restaurant images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'restaurant-images');

drop policy if exists "Admins can delete restaurant images" on storage.objects;
create policy "Admins can delete restaurant images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'restaurant-images');
