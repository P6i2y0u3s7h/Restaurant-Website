-- =============================================================================
-- Aurelia Restaurant — Complete Supabase Schema, RBAC Profiles & Strict RLS
-- Safe to re-run (idempotent) in Supabase Dashboard -> SQL Editor.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger for updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES TABLE (Secure Role-Based Access Control)
--    Roles: 'customer' (default on every signup) | 'admin' (DB-only assignment)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper function: checks if the current authenticated user has role = 'admin'
-- SECURITY DEFINER avoids infinite recursion inside RLS policies on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Auto-create customer profile on every new auth.users signup.
-- Always hardcodes role = 'customer' regardless of any client-supplied metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer',
    coalesce(new.raw_user_meta_data ->> 'avatar_url', null)
  )
  on conflict (id) do update
    set email = excluded.email,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent any client/customer from escalating their own role to 'admin'
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    -- Only SQL Editor / service_role (no auth.uid()) or an existing admin may alter roles
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Forbidden: users cannot modify their own role.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- NOTE: To promote your own account to admin, run this in Supabase SQL Editor:
--   update public.profiles set role = 'admin' where email = 'you@example.com';

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. MENU ITEMS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null,
  price numeric(10,2) not null check (price >= 0),
  original_price numeric(10,2) check (original_price is null or original_price >= price),
  badge text,
  image_url text not null,
  image_path text,
  dietary_tags text[] not null default '{}',
  pairing_note text,
  rating numeric(2,1) not null default 4.8 check (rating between 1 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  popularity_score integer not null default 80 check (popularity_score between 0 and 100),
  is_special boolean not null default false,
  is_featured_dish boolean not null default false,
  is_bestseller boolean not null default false,
  is_todays_special boolean not null default false,
  seasonal_collection text,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.menu_items drop constraint if exists menu_items_category_check;
alter table public.menu_items add column if not exists rating numeric(2,1) not null default 4.8;
alter table public.menu_items add column if not exists review_count integer not null default 0;
alter table public.menu_items add column if not exists popularity_score integer not null default 80;
alter table public.menu_items add column if not exists is_bestseller boolean not null default false;
alter table public.menu_items add column if not exists is_todays_special boolean not null default false;
alter table public.menu_items add column if not exists seasonal_collection text;

create index if not exists idx_menu_items_category on public.menu_items(category);
create index if not exists idx_menu_items_featured on public.menu_items(is_featured_dish) where is_featured_dish = true;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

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
-- 4. DISCOUNT COUPONS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text default '',
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_amount numeric(10,2) not null default 0 check (min_order_amount >= 0),
  max_discount numeric(10,2) check (max_discount is null or max_discount >= 0),
  expires_at date,
  usage_limit integer,
  used_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. ORDERS TABLE (Linked optionally to auth.users for Customer Order History)
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  order_type text not null default 'delivery' check (order_type in ('delivery', 'pickup')),
  delivery_address text default '',
  delivery_city text default '',
  delivery_pincode text default '',
  notes text default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  coupon_code text,
  tax_amount numeric(10,2) not null default 0,
  delivery_charge numeric(10,2) not null default 0,
  total_amount numeric(10,2) not null default 0,
  payment_method text not null default 'razorpay',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  razorpay_order_id text,
  razorpay_payment_id text,
  status text not null default 'placed' check (
    status in ('placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  status_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. RESERVATIONS TABLE (Linked optionally to auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  confirmation_code text not null unique,
  name text not null,
  phone text not null,
  email text not null,
  reservation_date date not null,
  reservation_time text not null,
  guests integer not null check (guests between 1 and 16),
  seating text not null default 'Main Dining',
  special_requests text default '',
  booking_channel text not null default 'web',
  email_sent boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reservations add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.reservations add column if not exists booking_channel text not null default 'web';
alter table public.reservations add column if not exists email_sent boolean not null default false;

create index if not exists idx_reservations_user_id on public.reservations(user_id);
create index if not exists idx_reservations_date on public.reservations(reservation_date desc);
create index if not exists idx_reservations_status on public.reservations(status);

drop trigger if exists trg_reservations_updated_at on public.reservations;
create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. NEWSLETTER SUBSCRIBERS TABLE
-- -----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 8. STRICT ROLE-BASED ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Profiles: users read/update only their own row (role escalation blocked by trigger); admins read all
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Categories: public reads active; ONLY admins mutate
drop policy if exists "Public can view active categories" on public.categories;
create policy "Public can view active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Menu Items: public reads available; ONLY admins mutate
drop policy if exists "Public can view available menu items" on public.menu_items;
create policy "Public can view available menu items"
  on public.menu_items for select
  using (is_available = true or public.is_admin());

drop policy if exists "Admins can insert menu items" on public.menu_items;
create policy "Admins can insert menu items"
  on public.menu_items for insert to authenticated with check (public.is_admin());

drop policy if exists "Admins can update menu items" on public.menu_items;
create policy "Admins can update menu items"
  on public.menu_items for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete menu items" on public.menu_items;
create policy "Admins can delete menu items"
  on public.menu_items for delete to authenticated using (public.is_admin());

-- Coupons: public reads active; ONLY admins mutate
drop policy if exists "Public can read active coupons" on public.coupons;
create policy "Public can read active coupons"
  on public.coupons for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons"
  on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Orders: customers read ONLY their own orders; ONLY admins view/update/delete all
drop policy if exists "Customers view own orders" on public.orders;
create policy "Customers view own orders"
  on public.orders for select to authenticated
  using (
    public.is_admin()
    or user_id = auth.uid()
    or lower(customer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "Admins can view orders" on public.orders;
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders"
  on public.orders for delete to authenticated using (public.is_admin());

-- Reservations: anyone can insert pending; customers read ONLY their own; ONLY admins manage all
drop policy if exists "Public can create reservations" on public.reservations;
create policy "Public can create reservations"
  on public.reservations for insert to anon, authenticated
  with check (status = 'pending');

drop policy if exists "Admins can view reservations" on public.reservations;
drop policy if exists "Customers view own reservations" on public.reservations;
create policy "Customers view own reservations"
  on public.reservations for select to authenticated
  using (
    public.is_admin()
    or user_id = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "Admins can update reservations" on public.reservations;
create policy "Admins can update reservations"
  on public.reservations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete reservations" on public.reservations;
create policy "Admins can delete reservations"
  on public.reservations for delete to authenticated using (public.is_admin());

-- Newsletter: anyone can subscribe; ONLY admins read/delete
drop policy if exists "Public can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Public can subscribe to newsletter"
  on public.newsletter_subscribers for insert to anon, authenticated with check (true);

drop policy if exists "Admins can view newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins can view newsletter subscribers"
  on public.newsletter_subscribers for select to authenticated using (public.is_admin());

drop policy if exists "Admins can delete newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins can delete newsletter subscribers"
  on public.newsletter_subscribers for delete to authenticated using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. REALTIME PUBLICATION
-- -----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception
  when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- 10. DEFAULT CATEGORIES & COUPONS SEED
-- -----------------------------------------------------------------------------
insert into public.categories (name, slug, description, sort_order) values
  ('Breakfast', 'breakfast', 'Artisanal morning plates and single-origin espresso.', 1),
  ('Lunch', 'lunch', 'Refined midday mains and seasonal bowls.', 2),
  ('Dinner', 'dinner', 'Wood-fired signatures and tasting-menu classics.', 3),
  ('Pizza', 'pizza', '72-hour fermented sourdough wood-oven pies.', 4),
  ('Burger', 'burger', 'Hearth-seared gourmet brioche burgers.', 5),
  ('Drinks', 'drinks', 'Smoked cocktails, cellar wines, and zero-proof pours.', 6),
  ('Desserts', 'desserts', 'Architectural patisserie and artisanal gelato.', 7)
on conflict (name) do nothing;

insert into public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, expires_at) values
  ('AURELIA20', '20% off orders above ₹1,500 (up to ₹600)', 'percentage', 20, 1500, 600, '2027-12-31'),
  ('WELCOME200', 'Flat ₹200 off your first online order above ₹900', 'fixed', 200, 900, null, '2027-12-31'),
  ('FEAST15', '15% off weekend dining orders above ₹2,000', 'percentage', 15, 2000, 750, '2027-06-30')
on conflict (code) do nothing;

-- -----------------------------------------------------------------------------
-- 11. STORAGE BUCKET & STRICT ADMIN WRITE POLICIES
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
  on storage.objects for select using (bucket_id = 'restaurant-images');

drop policy if exists "Admins can upload restaurant images" on storage.objects;
create policy "Admins can upload restaurant images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'restaurant-images' and public.is_admin());

drop policy if exists "Admins can update restaurant images" on storage.objects;
create policy "Admins can update restaurant images"
  on storage.objects for update to authenticated
  using (bucket_id = 'restaurant-images' and public.is_admin());

drop policy if exists "Admins can delete restaurant images" on storage.objects;
create policy "Admins can delete restaurant images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'restaurant-images' and public.is_admin());
