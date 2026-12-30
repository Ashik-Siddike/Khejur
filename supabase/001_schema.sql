-- ==============================================================================
-- MUSLIM CORNER — Portable PostgreSQL 17 / Supabase Schema (Zero Lock-In)
-- ==============================================================================
-- All tables use the `mc_` prefix so this schema can live safely in either:
--   1. A brand-new dedicated Supabase project, OR
--   2. An existing shared Supabase project (zero collision with other apps!).
--
-- To rebuild the entire backend on a NEW Supabase project:
--   1. Open SQL Editor -> Run `supabase/001_schema.sql` (this file).
--   2. Run `supabase/002_seed.sql`.
--   3. Create an Auth user (Authentication -> Users -> Add User).
--   4. Insert that user into `public.mc_admin_users` (see README.md).
--   5. Point `.env.local` / Vercel env vars to the new URL & Publishable Key.
-- ==============================================================================

-- Extensions
create extension if not exists pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. Shared updated_at Trigger Function (safe empty search_path)
-- ------------------------------------------------------------------------------
create or replace function public.mc_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 2. Admin Allowlist (`mc_admin_users`)
--    NEVER uses user_metadata; checked directly by RLS against auth.uid().
-- ------------------------------------------------------------------------------
create table if not exists public.mc_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default 'Store Owner',
  role text not null default 'owner' check (role in ('owner', 'editor')),
  created_at timestamptz not null default timezone('utc', now())
);

-- ------------------------------------------------------------------------------
-- 3. Date Varieties / Products (`mc_products`)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_products (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  name_bn text,
  arabic text not null default '',
  origin text not null,
  region_tag text not null,
  category text not null check (category in ('sacred', 'royal', 'soft', 'everyday')),
  flavor_notes jsonb not null default '[]'::jsonb,
  texture text not null default '',
  ripeness text not null default 'Tamr' check (ripeness in ('Khalal', 'Rutab', 'Tamr')),
  gi_approx text not null default '~55',
  fiber_g text not null default '6.5 g',
  potassium_mg text not null default '~600 mg',
  antioxidant text not null default 'High' check (antioxidant in ('Exceptional', 'High', 'Moderate-High', 'Balanced')),
  sweetness smallint not null default 3 check (sweetness between 1 and 5),
  chew smallint not null default 3 check (chew between 1 and 5),
  price_bdt numeric(10, 2) not null check (price_bdt >= 0),
  original_price_bdt numeric(10, 2),
  pack_weight text not null default '500 g',
  stock_qty integer not null default 50 check (stock_qty >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  badge text,
  skin_hex text not null default '#4D2212',
  highlight_hex text not null default '#8B4221',
  accent_hex text not null default '#C87B2D',
  image_url text,
  gallery_urls jsonb not null default '[]'::jsonb,
  pairing text not null default '',
  story text not null default '',
  story_bn text,
  sort_order integer not null default 100,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mc_products_active_sort
  on public.mc_products (is_active, sort_order, created_at desc);
create index if not exists idx_mc_products_category
  on public.mc_products (category) where is_active = true;

drop trigger if exists trg_mc_products_updated_at on public.mc_products;
create trigger trg_mc_products_updated_at
  before update on public.mc_products
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Keepsake Gift Box Presets (`mc_gift_presets`)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_gift_presets (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  name_bn text,
  subtitle text not null default '',
  slots integer not null default 4 check (slots between 1 and 12),
  default_ids jsonb not null default '[]'::jsonb,
  price_bdt numeric(10, 2) not null check (price_bdt >= 0),
  stock_qty integer not null default 25 check (stock_qty >= 0),
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_mc_gift_presets_updated_at on public.mc_gift_presets;
create trigger trg_mc_gift_presets_updated_at
  before update on public.mc_gift_presets
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Arabian Oasis Regions (`mc_oasis_regions`)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_oasis_regions (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  arabic text not null default '',
  subtitle text not null default '',
  coordinates text not null default '',
  soil text not null default '',
  harvest_window text not null default '',
  annual_yield text not null default '',
  signature_varieties jsonb not null default '[]'::jsonb,
  story text not null default '',
  surface_tint text not null default '#8A4D2F',
  horizon_tint text not null default '#CFA273',
  elevation_note text not null default '',
  image_url text,
  sort_order integer not null default 100,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_mc_oasis_regions_updated_at on public.mc_oasis_regions;
create trigger trg_mc_oasis_regions_updated_at
  before update on public.mc_oasis_regions
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Promo Coupons (`mc_coupons`)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_coupons (
  id bigserial primary key,
  code text not null unique check (code = upper(code)),
  discount_type text not null check (discount_type in ('fixed', 'percent')),
  discount_value numeric(10, 2) not null check (discount_value > 0),
  min_order_bdt numeric(10, 2) not null default 0 check (min_order_bdt >= 0),
  max_discount_bdt numeric(10, 2),
  usage_limit integer check (usage_limit is null or usage_limit >= 1),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_mc_coupons_updated_at on public.mc_coupons;
create trigger trg_mc_coupons_updated_at
  before update on public.mc_coupons
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 7. Storefront & WhatsApp Settings (`mc_settings` — single row id = 1)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Muslim Corner',
  whatsapp_number text not null default '+8801700000000',
  messenger_page_id text not null default '',
  bkash_number text not null default '',
  nagad_number text not null default '',
  rocket_number text not null default '',
  delivery_charge_dhaka numeric(10, 2) not null default 80 check (delivery_charge_dhaka >= 0),
  delivery_charge_outside numeric(10, 2) not null default 140 check (delivery_charge_outside >= 0),
  free_shipping_threshold numeric(10, 2) not null default 3500 check (free_shipping_threshold >= 0),
  show_announcement boolean not null default false,
  announcement_text_en text not null default 'Fresh seasonal harvest · Free delivery in Dhaka over ৳3,500',
  announcement_text_bn text not null default 'নতুন মৌসুমের খেজুর · ৩,৫০০৳+ অর্ডারে ঢাকায় ফ্রি ডেলিভারি',
  stock_urgency_text text not null default '',
  facebook_page_url text not null default '',
  instagram_url text not null default '',
  facebook_pixel_id text not null default '',
  tiktok_pixel_id text not null default '',
  footer_phone text not null default '+880 1700-000000',
  footer_email text not null default 'hello@muslimcorner.example',
  footer_address text not null default 'Dhaka, Bangladesh',
  footer_copyright text not null default '© 2026 Muslim Corner. All rights reserved.',
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_mc_settings_updated_at on public.mc_settings;
create trigger trg_mc_settings_updated_at
  before update on public.mc_settings
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 8. Orders (`mc_orders`) — NO direct public SELECT/INSERT!
--    Public checkout writes strictly via `mc_create_order` RPC (recomputes
--    every price, coupon & shipping charge server-side!).
-- ------------------------------------------------------------------------------
create table if not exists public.mc_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_phone_digits text not null,
  customer_email text not null default '',
  address text not null,
  district text not null default 'Dhaka',
  thana text not null default '',
  customer_note text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal_bdt numeric(10, 2) not null check (subtotal_bdt >= 0),
  discount_bdt numeric(10, 2) not null default 0 check (discount_bdt >= 0),
  coupon_code text,
  delivery_charge_bdt numeric(10, 2) not null default 0 check (delivery_charge_bdt >= 0),
  total_bdt numeric(10, 2) not null check (total_bdt >= 0),
  advance_paid_bdt numeric(10, 2) not null default 0 check (advance_paid_bdt >= 0),
  payment_method text not null default 'COD' check (payment_method in ('COD', 'BKASH', 'NAGAD', 'ROCKET')),
  transaction_id text not null default '',
  sender_phone text not null default '',
  order_status text not null default 'Pending' check (order_status in ('Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  estimated_delivery text not null default '2–4 Business Days',
  whatsapp_clicked boolean not null default false,
  admin_notes text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mc_orders_created_at on public.mc_orders (created_at desc);
create index if not exists idx_mc_orders_status on public.mc_orders (order_status);
create index if not exists idx_mc_orders_phone_digits on public.mc_orders (customer_phone_digits);

drop trigger if exists trg_mc_orders_updated_at on public.mc_orders;
create trigger trg_mc_orders_updated_at
  before update on public.mc_orders
  for each row execute function public.mc_set_updated_at();

-- ------------------------------------------------------------------------------
-- 9. Daily Anonymous Analytics (`mc_analytics`)
-- ------------------------------------------------------------------------------
create table if not exists public.mc_analytics (
  date date primary key default current_date,
  page_views integer not null default 0,
  whatsapp_clicks integer not null default 0,
  orders_count integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

-- ==============================================================================
-- 10. Row-Level Security & Explicit Grants (Defense in Depth)
-- ==============================================================================
alter table public.mc_admin_users enable row level security;
alter table public.mc_products enable row level security;
alter table public.mc_gift_presets enable row level security;
alter table public.mc_oasis_regions enable row level security;
alter table public.mc_coupons enable row level security;
alter table public.mc_settings enable row level security;
alter table public.mc_orders enable row level security;
alter table public.mc_analytics enable row level security;

-- Explicit table grants for Data API roles
grant usage on schema public to anon, authenticated;
grant select on public.mc_products, public.mc_gift_presets, public.mc_oasis_regions, public.mc_settings to anon, authenticated;
grant select on public.mc_admin_users to anon, authenticated;
grant select, insert, update, delete on public.mc_products, public.mc_gift_presets, public.mc_oasis_regions, public.mc_coupons, public.mc_settings, public.mc_orders, public.mc_analytics to authenticated;
grant usage, select on sequence public.mc_coupons_id_seq to authenticated;

-- mc_admin_users: each authenticated user can ONLY read their own allowlist row
drop policy if exists mc_admin_self_select on public.mc_admin_users;
create policy mc_admin_self_select on public.mc_admin_users
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- mc_products: public reads active rows; admins manage all rows
drop policy if exists mc_products_public_read on public.mc_products;
create policy mc_products_public_read on public.mc_products
  for select to anon, authenticated
  using (
    is_active = true
    or exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists mc_products_admin_insert on public.mc_products;
create policy mc_products_admin_insert on public.mc_products
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_products_admin_update on public.mc_products;
create policy mc_products_admin_update on public.mc_products
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_products_admin_delete on public.mc_products;
create policy mc_products_admin_delete on public.mc_products
  for delete to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_gift_presets: public reads active; admins manage all
drop policy if exists mc_gifts_public_read on public.mc_gift_presets;
create policy mc_gifts_public_read on public.mc_gift_presets
  for select to anon, authenticated
  using (
    is_active = true
    or exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists mc_gifts_admin_insert on public.mc_gift_presets;
create policy mc_gifts_admin_insert on public.mc_gift_presets
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_gifts_admin_update on public.mc_gift_presets;
create policy mc_gifts_admin_update on public.mc_gift_presets
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_gifts_admin_delete on public.mc_gift_presets;
create policy mc_gifts_admin_delete on public.mc_gift_presets
  for delete to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_oasis_regions: public reads all; admins manage all
drop policy if exists mc_regions_public_read on public.mc_oasis_regions;
create policy mc_regions_public_read on public.mc_oasis_regions
  for select to anon, authenticated
  using (true);

drop policy if exists mc_regions_admin_insert on public.mc_oasis_regions;
create policy mc_regions_admin_insert on public.mc_oasis_regions
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_regions_admin_update on public.mc_oasis_regions;
create policy mc_regions_admin_update on public.mc_oasis_regions
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_regions_admin_delete on public.mc_oasis_regions;
create policy mc_regions_admin_delete on public.mc_oasis_regions
  for delete to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_settings: public reads single row; admins update/insert
drop policy if exists mc_settings_public_read on public.mc_settings;
create policy mc_settings_public_read on public.mc_settings
  for select to anon, authenticated
  using (true);

drop policy if exists mc_settings_admin_insert on public.mc_settings;
create policy mc_settings_admin_insert on public.mc_settings
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_settings_admin_update on public.mc_settings;
create policy mc_settings_admin_update on public.mc_settings
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_coupons: ADMIN ONLY (public checks single coupon via mc_validate_coupon RPC)
drop policy if exists mc_coupons_admin_select on public.mc_coupons;
create policy mc_coupons_admin_select on public.mc_coupons
  for select to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_coupons_admin_insert on public.mc_coupons;
create policy mc_coupons_admin_insert on public.mc_coupons
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_coupons_admin_update on public.mc_coupons;
create policy mc_coupons_admin_update on public.mc_coupons
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_coupons_admin_delete on public.mc_coupons;
create policy mc_coupons_admin_delete on public.mc_coupons
  for delete to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_orders: ADMIN ONLY direct table access (public uses hardened RPCs!)
drop policy if exists mc_orders_admin_select on public.mc_orders;
create policy mc_orders_admin_select on public.mc_orders
  for select to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_orders_admin_insert on public.mc_orders;
create policy mc_orders_admin_insert on public.mc_orders
  for insert to authenticated
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_orders_admin_update on public.mc_orders;
create policy mc_orders_admin_update on public.mc_orders
  for update to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

drop policy if exists mc_orders_admin_delete on public.mc_orders;
create policy mc_orders_admin_delete on public.mc_orders
  for delete to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- mc_analytics: ADMIN ONLY direct read/write (public increments via RPC)
drop policy if exists mc_analytics_admin_all on public.mc_analytics;
create policy mc_analytics_admin_all on public.mc_analytics
  for all to authenticated
  using (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid())));

-- ==============================================================================
-- 11. Hardened Public RPCs (Zero Price Tampering, Zero Customer Data Leak!)
-- ==============================================================================

-- 11a. Validate a single coupon safely
create or replace function public.mc_validate_coupon(p_code text, p_subtotal numeric)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_c public.mc_coupons%rowtype;
  v_discount numeric := 0;
begin
  if v_code = '' or p_subtotal is null or p_subtotal <= 0 then
    return jsonb_build_object('valid', false, 'message', 'Enter a valid coupon code.');
  end if;

  select * into v_c
  from public.mc_coupons
  where code = v_code and is_active = true;

  if not found then
    return jsonb_build_object('valid', false, 'message', 'Coupon code not found or inactive.');
  end if;

  if v_c.expires_at is not null and v_c.expires_at < timezone('utc', now()) then
    return jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  end if;

  if v_c.usage_limit is not null and v_c.used_count >= v_c.usage_limit then
    return jsonb_build_object('valid', false, 'message', 'Coupon usage limit reached.');
  end if;

  if p_subtotal < v_c.min_order_bdt then
    return jsonb_build_object(
      'valid', false,
      'message', format('Minimum order ৳%s required for %s.', v_c.min_order_bdt::int, v_c.code)
    );
  end if;

  if v_c.discount_type = 'fixed' then
    v_discount := least(v_c.discount_value, p_subtotal);
  else
    v_discount := round((p_subtotal * v_c.discount_value) / 100.0);
    if v_c.max_discount_bdt is not null then
      v_discount := least(v_discount, v_c.max_discount_bdt);
    end if;
    v_discount := least(v_discount, p_subtotal);
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_c.code,
    'discount_bdt', v_discount,
    'description', v_c.description,
    'message', format('Coupon %s applied (-৳%s)', v_c.code, v_discount::int)
  );
end;
$$;

-- 11b. Create a verified order atomically (server-side price, coupon & delivery!)
create or replace function public.mc_create_order(
  p_customer_name text,
  p_customer_phone text,
  p_address text,
  p_district text,
  p_thana text default '',
  p_customer_email text default '',
  p_customer_note text default '',
  p_payment_method text default 'COD',
  p_transaction_id text default '',
  p_sender_phone text default '',
  p_coupon_code text default '',
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(coalesce(p_customer_name, ''));
  v_phone text := trim(coalesce(p_customer_phone, ''));
  v_digits text := regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g');
  v_addr text := trim(coalesce(p_address, ''));
  v_district text := coalesce(nullif(trim(p_district), ''), 'Dhaka');
  v_method text := upper(coalesce(nullif(trim(p_payment_method), ''), 'COD'));
  v_elem jsonb;
  v_kind text;
  v_item_id text;
  v_qty integer;
  v_note text;
  v_unit_price numeric;
  v_item_name text;
  v_item_sub text;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_applied_coupon text := null;
  v_delivery numeric := 80;
  v_total numeric := 0;
  v_clean_items jsonb := '[]'::jsonb;
  v_settings public.mc_settings%rowtype;
  v_coupon_res jsonb;
  v_order_num text;
  v_order_row public.mc_orders%rowtype;
  v_prod public.mc_products%rowtype;
  v_gift public.mc_gift_presets%rowtype;
begin
  if length(v_name) < 2 then
    raise exception 'Customer name is required.';
  end if;
  if length(v_digits) < 10 or length(v_digits) > 15 then
    raise exception 'Please enter a valid mobile phone number.';
  end if;
  if length(v_addr) < 5 then
    raise exception 'Delivery address is required.';
  end if;
  if v_method not in ('COD', 'BKASH', 'NAGAD', 'ROCKET') then
    raise exception 'Invalid payment method.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your Iftar box is empty.';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Too many line items in one order.';
  end if;
  if v_method <> 'COD' and (trim(coalesce(p_transaction_id, '')) = '' or trim(coalesce(p_sender_phone, '')) = '') then
    raise exception 'Transaction ID and sender phone are required for %.', v_method;
  end if;

  -- Load store settings
  select * into v_settings from public.mc_settings where id = 1;

  -- Re-price every line item strictly from database tables
  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_kind := lower(coalesce(v_elem->>'kind', 'product'));
    v_item_id := trim(coalesce(v_elem->>'id', ''));
    v_qty := greatest(1, least(50, coalesce((v_elem->>'qty')::integer, 1)));
    v_note := left(trim(coalesce(v_elem->>'note', '')), 200);

    if v_kind = 'gift' then
      select * into v_gift from public.mc_gift_presets where id = v_item_id and is_active = true;
      if not found then
        raise exception 'Gift box "%" is no longer available.', v_item_id;
      end if;
      v_unit_price := v_gift.price_bdt;
      v_item_name := v_gift.name;
      v_item_sub := coalesce(nullif(v_note, ''), v_gift.subtitle);
    else
      select * into v_prod from public.mc_products where id = v_item_id and is_active = true;
      if not found then
        raise exception 'Date variety "%" is no longer available.', v_item_id;
      end if;
      v_unit_price := v_prod.price_bdt;
      v_item_name := v_prod.name;
      v_item_sub := v_prod.pack_weight || ' · ' || v_prod.origin;
      -- Decrement stock safely if tracked
      update public.mc_products
        set stock_qty = greatest(0, stock_qty - v_qty)
        where id = v_prod.id;
    end if;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_clean_items := v_clean_items || jsonb_build_array(
      jsonb_build_object(
        'kind', v_kind,
        'id', v_item_id,
        'name', v_item_name,
        'subtitle', v_item_sub,
        'unit_price_bdt', v_unit_price,
        'qty', v_qty,
        'line_total_bdt', v_unit_price * v_qty
      )
    );
  end loop;

  -- Validate coupon atomically if supplied
  if trim(coalesce(p_coupon_code, '')) <> '' then
    v_coupon_res := public.mc_validate_coupon(p_coupon_code, v_subtotal);
    if coalesce((v_coupon_res->>'valid')::boolean, false) then
      v_applied_coupon := v_coupon_res->>'code';
      v_discount := coalesce((v_coupon_res->>'discount_bdt')::numeric, 0);
      update public.mc_coupons
        set used_count = used_count + 1
        where code = v_applied_coupon;
    end if;
  end if;

  -- Compute shipping server-side
  if lower(v_district) like '%dhaka%' and lower(v_district) not like '%outside%' then
    v_delivery := coalesce(v_settings.delivery_charge_dhaka, 80);
  else
    v_delivery := coalesce(v_settings.delivery_charge_outside, 140);
  end if;

  if coalesce(v_settings.free_shipping_threshold, 0) > 0 and (v_subtotal - v_discount) >= v_settings.free_shipping_threshold then
    v_delivery := 0;
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_delivery);

  -- Generate unique human-readable order number: MC-YYYY-XXXXXX
  v_order_num := 'MC-' || to_char(timezone('utc', now()), 'YYYY') || '-' || lpad((floor(random() * 900000) + 100000)::text, 6, '0');

  insert into public.mc_orders (
    order_number,
    customer_name,
    customer_phone,
    customer_phone_digits,
    customer_email,
    address,
    district,
    thana,
    customer_note,
    items,
    subtotal_bdt,
    discount_bdt,
    coupon_code,
    delivery_charge_bdt,
    total_bdt,
    advance_paid_bdt,
    payment_method,
    transaction_id,
    sender_phone,
    order_status,
    estimated_delivery
  ) values (
    v_order_num,
    left(v_name, 120),
    left(v_phone, 30),
    v_digits,
    left(trim(coalesce(p_customer_email, '')), 120),
    left(v_addr, 400),
    left(v_district, 80),
    left(trim(coalesce(p_thana, '')), 80),
    left(trim(coalesce(p_customer_note, '')), 400),
    v_clean_items,
    v_subtotal,
    v_discount,
    v_applied_coupon,
    v_delivery,
    v_total,
    case when v_method = 'COD' then 0 else v_total end,
    v_method,
    case when v_method = 'COD' then 'COD-' || v_order_num else left(trim(p_transaction_id), 64) end,
    case when v_method = 'COD' then left(v_phone, 30) else left(trim(p_sender_phone), 30) end,
    'Pending',
    case when lower(v_district) like '%dhaka%' and lower(v_district) not like '%outside%' then '1–2 Business Days' else '2–4 Business Days' end
  )
  returning * into v_order_row;

  -- Record daily order count
  insert into public.mc_analytics (date, orders_count)
    values (current_date, 1)
    on conflict (date) do update
      set orders_count = public.mc_analytics.orders_count + 1,
          updated_at = timezone('utc', now());

  return jsonb_build_object(
    'order_number', v_order_row.order_number,
    'customer_name', v_order_row.customer_name,
    'customer_phone', v_order_row.customer_phone,
    'address', v_order_row.address,
    'district', v_order_row.district,
    'thana', v_order_row.thana,
    'items', v_order_row.items,
    'subtotal_bdt', v_order_row.subtotal_bdt,
    'discount_bdt', v_order_row.discount_bdt,
    'coupon_code', v_order_row.coupon_code,
    'delivery_charge_bdt', v_order_row.delivery_charge_bdt,
    'total_bdt', v_order_row.total_bdt,
    'payment_method', v_order_row.payment_method,
    'transaction_id', v_order_row.transaction_id,
    'order_status', v_order_row.order_status,
    'estimated_delivery', v_order_row.estimated_delivery,
    'created_at', v_order_row.created_at
  );
end;
$$;

-- 11c. Safe public order tracking (requires BOTH Order Number + Phone last digits!)
create or replace function public.mc_track_order(p_order_number text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_num text := upper(trim(coalesce(p_order_number, '')));
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_last6 text;
  v_o public.mc_orders%rowtype;
begin
  if v_num = '' or length(v_phone_digits) < 6 then
    return jsonb_build_object('found', false, 'message', 'Provide both your Order Number and mobile number.');
  end if;

  v_last6 := right(v_phone_digits, 6);

  select * into v_o
  from public.mc_orders
  where order_number = v_num
    and right(customer_phone_digits, 6) = v_last6
  limit 1;

  if not found then
    return jsonb_build_object('found', false, 'message', 'No matching order found. Please check your Order Number and phone.');
  end if;

  return jsonb_build_object(
    'found', true,
    'order', jsonb_build_object(
      'order_number', v_o.order_number,
      'customer_name', v_o.customer_name,
      'district', v_o.district,
      'items', v_o.items,
      'subtotal_bdt', v_o.subtotal_bdt,
      'discount_bdt', v_o.discount_bdt,
      'delivery_charge_bdt', v_o.delivery_charge_bdt,
      'total_bdt', v_o.total_bdt,
      'payment_method', v_o.payment_method,
      'order_status', v_o.order_status,
      'estimated_delivery', v_o.estimated_delivery,
      'created_at', v_o.created_at,
      'updated_at', v_o.updated_at
    )
  );
end;
$$;

-- 11d. Safe daily analytics increment (strictly whitelisted metric names)
create or replace function public.mc_increment_analytics(p_metric text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_metric = 'page_views' then
    insert into public.mc_analytics (date, page_views)
      values (current_date, 1)
      on conflict (date) do update
        set page_views = public.mc_analytics.page_views + 1,
            updated_at = timezone('utc', now());
  elsif p_metric = 'whatsapp_clicks' then
    insert into public.mc_analytics (date, whatsapp_clicks)
      values (current_date, 1)
      on conflict (date) do update
        set whatsapp_clicks = public.mc_analytics.whatsapp_clicks + 1,
            updated_at = timezone('utc', now());
  end if;
end;
$$;

-- Lock down RPC execution strictly to intended callers
revoke all on function public.mc_validate_coupon(text, numeric) from public;
grant execute on function public.mc_validate_coupon(text, numeric) to anon, authenticated;

revoke all on function public.mc_create_order(text, text, text, text, text, text, text, text, text, text, text, jsonb) from public;
grant execute on function public.mc_create_order(text, text, text, text, text, text, text, text, text, text, text, jsonb) to anon, authenticated;

revoke all on function public.mc_track_order(text, text) from public;
grant execute on function public.mc_track_order(text, text) to anon, authenticated;

revoke all on function public.mc_increment_analytics(text) from public;
grant execute on function public.mc_increment_analytics(text) to anon, authenticated;

-- ==============================================================================
-- 12. Supabase Storage Bucket (`mc-media`) for Admin Product/Oasis Photo Uploads
-- ==============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'mc-media',
  'mc-media',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png', 'image/avif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/avif'];

-- Public can view uploaded photos
drop policy if exists mc_media_public_read on storage.objects;
create policy mc_media_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'mc-media');

-- Admins can upload, upsert (needs INSERT + SELECT + UPDATE!), and delete photos
drop policy if exists mc_media_admin_insert on storage.objects;
create policy mc_media_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'mc-media'
    and exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists mc_media_admin_update on storage.objects;
create policy mc_media_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'mc-media'
    and exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'mc-media'
    and exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  );

drop policy if exists mc_media_admin_delete on storage.objects;
create policy mc_media_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'mc-media'
    and exists (select 1 from public.mc_admin_users a where a.user_id = (select auth.uid()))
  );
