-- Muslim Corner — Complete E-Commerce Upgrade Migration (003)
-- Safe & idempotent: adds categories, product variants, per-category product ordering,
-- bKash/payment verification, courier tracking, floating-date & section visibility controls.

-- 1. CATEGORIES (dynamic show/hide, full EN/BN editing, custom ordering)
CREATE TABLE IF NOT EXISTS public.mc_categories (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$'),
  name_en text NOT NULL,
  name_bn text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  description_bn text NOT NULL DEFAULT '',
  image_url text,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS mc_categories_set_updated_at ON public.mc_categories;
CREATE TRIGGER mc_categories_set_updated_at
  BEFORE UPDATE ON public.mc_categories
  FOR EACH ROW EXECUTE FUNCTION public.mc_set_updated_at();

INSERT INTO public.mc_categories (id, name_en, name_bn, description_en, description_bn, is_visible, sort_order)
VALUES
  ('sacred', 'Madinah Origins', 'মদিনার ঐতিহ্যবাহী', 'Revered harvests from the orchards of Al-Madinah.', 'মদিনা মুনাওয়ারার বরকতময় বাগান থেকে সংগৃহীত খেজুর।', true, 1),
  ('royal', 'Royal Table', 'রাজকীয় সংগ্রহ', 'Large, celebratory dates prized for gifting and gatherings.', 'আপ্যায়ন ও উপহারের জন্য বড় আকারের রাজকীয় খেজুর।', true, 2),
  ('soft', 'Soft & Melting', 'নরম ও রসালো', 'Silky Rutab and honey-soft varieties that melt on the palate.', 'মুখে নিতেই গলে যাওয়া কোমল ও মধুর খেজুর।', true, 3),
  ('everyday', 'Everyday', 'প্রতিদিনের জন্য', 'Wholesome, lightly sweet daily staples for family Iftar.', 'পরিবারের প্রতিদিনের ইফতার ও নাশতার জন্য পরিমিত মিষ্টি খেজুর।', true, 4)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.mc_categories ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.mc_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.mc_categories TO authenticated;

DROP POLICY IF EXISTS mc_categories_public_read ON public.mc_categories;
CREATE POLICY mc_categories_public_read ON public.mc_categories
  FOR SELECT TO anon, authenticated
  USING (
    is_visible = true
    OR EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS mc_categories_admin_insert ON public.mc_categories;
CREATE POLICY mc_categories_admin_insert ON public.mc_categories
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS mc_categories_admin_update ON public.mc_categories;
CREATE POLICY mc_categories_admin_update ON public.mc_categories
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS mc_categories_admin_delete ON public.mc_categories;
CREATE POLICY mc_categories_admin_delete ON public.mc_categories
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

-- 2. PRODUCTS UPGRADE (dynamic category FK + per-category ordering)
ALTER TABLE public.mc_products DROP CONSTRAINT IF EXISTS mc_products_category_check;
ALTER TABLE public.mc_products ADD COLUMN IF NOT EXISTS category_sort_order integer NOT NULL DEFAULT 100;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'mc_products_category_fkey'
  ) THEN
    ALTER TABLE public.mc_products
      ADD CONSTRAINT mc_products_category_fkey
      FOREIGN KEY (category) REFERENCES public.mc_categories(id)
      ON UPDATE CASCADE;
  END IF;
END $$;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY category ORDER BY sort_order ASC, id ASC) AS rn
  FROM public.mc_products
)
UPDATE public.mc_products p
SET category_sort_order = ranked.rn
FROM ranked
WHERE p.id = ranked.id AND p.category_sort_order = 100;

CREATE INDEX IF NOT EXISTS mc_products_category_order_idx
  ON public.mc_products (category, category_sort_order, sort_order);

-- 3. PRODUCT VARIANTS (e.g. 500 g, 1 kg, 2 kg per product with separate price & stock)
CREATE TABLE IF NOT EXISTS public.mc_product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES public.mc_products(id) ON DELETE CASCADE,
  label text NOT NULL,
  sku text NOT NULL DEFAULT '',
  price_bdt numeric NOT NULL CHECK (price_bdt >= 0),
  compare_price_bdt numeric CHECK (compare_price_bdt IS NULL OR compare_price_bdt >= 0),
  stock_qty integer NOT NULL DEFAULT 25 CHECK (stock_qty >= 0),
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS mc_product_variants_product_idx
  ON public.mc_product_variants (product_id, sort_order);

DROP TRIGGER IF EXISTS mc_product_variants_set_updated_at ON public.mc_product_variants;
CREATE TRIGGER mc_product_variants_set_updated_at
  BEFORE UPDATE ON public.mc_product_variants
  FOR EACH ROW EXECUTE FUNCTION public.mc_set_updated_at();

ALTER TABLE public.mc_product_variants ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.mc_product_variants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.mc_product_variants TO authenticated;

DROP POLICY IF EXISTS mc_variants_public_read ON public.mc_product_variants;
CREATE POLICY mc_variants_public_read ON public.mc_product_variants
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS mc_variants_admin_insert ON public.mc_product_variants;
CREATE POLICY mc_variants_admin_insert ON public.mc_product_variants
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS mc_variants_admin_update ON public.mc_product_variants;
CREATE POLICY mc_variants_admin_update ON public.mc_product_variants
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS mc_variants_admin_delete ON public.mc_product_variants;
CREATE POLICY mc_variants_admin_delete ON public.mc_product_variants
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid())));

-- Seed starter variants only for products with zero variants yet (500 g + 1 kg etc.)
INSERT INTO public.mc_product_variants (product_id, label, sku, price_bdt, stock_qty, is_default, is_active, sort_order)
SELECT
  p.id,
  p.pack_weight,
  upper(p.id) || '-' || upper(regexp_replace(p.pack_weight, '\s+', '', 'g')),
  p.price_bdt,
  p.stock_qty,
  true,
  true,
  1
FROM public.mc_products p
WHERE NOT EXISTS (SELECT 1 FROM public.mc_product_variants v WHERE v.product_id = p.id);

INSERT INTO public.mc_product_variants (product_id, label, sku, price_bdt, compare_price_bdt, stock_qty, is_default, is_active, sort_order)
SELECT
  p.id,
  CASE
    WHEN p.pack_weight ILIKE '%1 kg%' THEN '500 g'
    WHEN p.pack_weight ILIKE '%600%' THEN '1.2 kg'
    ELSE '1 kg'
  END,
  upper(p.id) || CASE
    WHEN p.pack_weight ILIKE '%1 kg%' THEN '-500G'
    WHEN p.pack_weight ILIKE '%600%' THEN '-1.2KG'
    ELSE '-1KG'
  END,
  CASE
    WHEN p.pack_weight ILIKE '%1 kg%' THEN round((p.price_bdt * 0.54) / 10) * 10
    ELSE round((p.price_bdt * 1.9) / 10) * 10
  END,
  CASE
    WHEN p.pack_weight ILIKE '%1 kg%' THEN NULL
    ELSE round((p.price_bdt * 2) / 10) * 10
  END,
  greatest(10, round(p.stock_qty * 0.6)::int),
  false,
  true,
  2
FROM public.mc_products p
WHERE (SELECT count(*) FROM public.mc_product_variants v WHERE v.product_id = p.id) = 1;

-- 4. ORDERS UPGRADE (payment verification status + courier tracking)
ALTER TABLE public.mc_orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'pending_verification', 'paid', 'refunded')),
  ADD COLUMN IF NOT EXISTS courier_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tracking_code text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_verified_at timestamptz;

UPDATE public.mc_orders
SET payment_status = 'pending_verification'
WHERE payment_method IN ('BKASH', 'NAGAD', 'ROCKET')
  AND payment_status = 'unpaid'
  AND coalesce(trim(transaction_id), '') <> '';

-- 5. COUPONS UPGRADE (optional start date alongside existing expires_at)
ALTER TABLE public.mc_coupons
  ADD COLUMN IF NOT EXISTS starts_at timestamptz;

-- 6. SETTINGS UPGRADE (floating date, section visibility, payment toggles, site meta)
ALTER TABLE public.mc_settings
  ADD COLUMN IF NOT EXISTS show_floating_date boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS section_visibility jsonb NOT NULL DEFAULT '{"canopy":true,"ripening":true,"anatomy":true,"oasis":true,"heritage":true,"iftar":true,"collection":true,"pairing":true,"gifting":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS bkash_account_type text NOT NULL DEFAULT 'Personal',
  ADD COLUMN IF NOT EXISTS payment_instructions_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_instructions_bn text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cod_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS bkash_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS nagad_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS rocket_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS low_stock_threshold integer NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS hero_tagline_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS hero_tagline_bn text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS site_meta_title text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS site_meta_description text NOT NULL DEFAULT '';

-- 7. HARDENED COUPON VALIDATION RPC (supports starts_at + expires_at + usage_limit + min spend)
CREATE OR REPLACE FUNCTION public.mc_validate_coupon(p_code text, p_subtotal numeric)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_c public.mc_coupons%rowtype;
  v_discount numeric := 0;
begin
  if v_code = '' or p_subtotal is null or p_subtotal <= 0 then
    return jsonb_build_object('valid', false, 'message', 'Enter a valid coupon code.');
  end if;
  select * into v_c from public.mc_coupons where code = v_code and is_active = true;
  if not found then
    return jsonb_build_object('valid', false, 'message', 'Coupon code not found or inactive.');
  end if;
  if v_c.starts_at is not null and v_c.starts_at > timezone('utc', now()) then
    return jsonb_build_object('valid', false, 'message', 'This coupon is not active yet.');
  end if;
  if v_c.expires_at is not null and v_c.expires_at < timezone('utc', now()) then
    return jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  end if;
  if v_c.usage_limit is not null and v_c.used_count >= v_c.usage_limit then
    return jsonb_build_object('valid', false, 'message', 'Coupon usage limit reached.');
  end if;
  if p_subtotal < v_c.min_order_bdt then
    return jsonb_build_object('valid', false, 'message', format('Minimum order ৳%s required for %s.', v_c.min_order_bdt::int, v_c.code));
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
$function$;

-- 8. HARDENED ORDER CREATION RPC (server-side variant pricing + bKash payment_status)
CREATE OR REPLACE FUNCTION public.mc_create_order(
  p_customer_name text,
  p_customer_phone text,
  p_address text,
  p_district text,
  p_thana text DEFAULT ''::text,
  p_customer_email text DEFAULT ''::text,
  p_customer_note text DEFAULT ''::text,
  p_payment_method text DEFAULT 'COD'::text,
  p_transaction_id text DEFAULT ''::text,
  p_sender_phone text DEFAULT ''::text,
  p_coupon_code text DEFAULT ''::text,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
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
  v_variant_id_text text;
  v_variant_id uuid;
  v_qty integer;
  v_note text;
  v_unit_price numeric;
  v_item_name text;
  v_item_sub text;
  v_variant_label text;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_applied_coupon text := null;
  v_delivery numeric := 80;
  v_total numeric := 0;
  v_pay_status text := 'unpaid';
  v_clean_items jsonb := '[]'::jsonb;
  v_settings public.mc_settings%rowtype;
  v_coupon_res jsonb;
  v_order_num text;
  v_order_row public.mc_orders%rowtype;
  v_prod public.mc_products%rowtype;
  v_var public.mc_product_variants%rowtype;
  v_gift public.mc_gift_presets%rowtype;
begin
  if length(v_name) < 2 then raise exception 'Customer name is required.'; end if;
  if length(v_digits) < 10 or length(v_digits) > 15 then raise exception 'Please enter a valid mobile phone number.'; end if;
  if length(v_addr) < 5 then raise exception 'Delivery address is required.'; end if;
  if v_method not in ('COD', 'BKASH', 'NAGAD', 'ROCKET') then raise exception 'Invalid payment method.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your Iftar box is empty.'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Too many line items in one order.'; end if;
  if v_method <> 'COD' and (trim(coalesce(p_transaction_id, '')) = '' or trim(coalesce(p_sender_phone, '')) = '') then
    raise exception 'Transaction ID and sender phone are required for %.', v_method;
  end if;

  select * into v_settings from public.mc_settings where id = 1;

  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_kind := lower(coalesce(v_elem->>'kind', 'product'));
    v_item_id := trim(coalesce(v_elem->>'id', ''));
    v_variant_id_text := trim(coalesce(v_elem->>'variantId', v_elem->>'variant_id', ''));
    v_qty := greatest(1, least(50, coalesce((v_elem->>'qty')::integer, 1)));
    v_note := left(trim(coalesce(v_elem->>'note', '')), 200);
    v_variant_label := null;
    v_variant_id := null;

    if v_kind = 'gift' then
      select * into v_gift from public.mc_gift_presets where id = v_item_id and is_active = true;
      if not found then raise exception 'Gift box "%" is no longer available.', v_item_id; end if;
      v_unit_price := v_gift.price_bdt;
      v_item_name := v_gift.name;
      v_item_sub := coalesce(nullif(v_note, ''), v_gift.subtitle);
    else
      select * into v_prod from public.mc_products where id = v_item_id and is_active = true;
      if not found then raise exception 'Date variety "%" is no longer available.', v_item_id; end if;

      if v_variant_id_text <> '' then
        begin
          v_variant_id := v_variant_id_text::uuid;
        exception when others then
          v_variant_id := null;
        end;
      end if;

      if v_variant_id is not null then
        select * into v_var
        from public.mc_product_variants
        where id = v_variant_id and product_id = v_prod.id and is_active = true;
        if found then
          v_unit_price := v_var.price_bdt;
          v_variant_label := v_var.label;
          v_item_name := v_prod.name;
          v_item_sub := v_var.label || ' · ' || v_prod.origin;
          update public.mc_product_variants
          set stock_qty = greatest(0, stock_qty - v_qty)
          where id = v_var.id;
        else
          v_variant_id := null;
          v_unit_price := v_prod.price_bdt;
          v_item_name := v_prod.name;
          v_item_sub := v_prod.pack_weight || ' · ' || v_prod.origin;
        end if;
      else
        v_unit_price := v_prod.price_bdt;
        v_item_name := v_prod.name;
        v_item_sub := v_prod.pack_weight || ' · ' || v_prod.origin;
      end if;

      update public.mc_products set stock_qty = greatest(0, stock_qty - v_qty) where id = v_prod.id;
    end if;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
    v_clean_items := v_clean_items || jsonb_build_array(
      jsonb_build_object(
        'kind', v_kind,
        'id', v_item_id,
        'variant_id', v_variant_id,
        'variant_label', v_variant_label,
        'name', v_item_name,
        'subtitle', v_item_sub,
        'unit_price_bdt', v_unit_price,
        'qty', v_qty,
        'line_total_bdt', v_unit_price * v_qty
      )
    );
  end loop;

  if trim(coalesce(p_coupon_code, '')) <> '' then
    v_coupon_res := public.mc_validate_coupon(p_coupon_code, v_subtotal);
    if coalesce((v_coupon_res->>'valid')::boolean, false) then
      v_applied_coupon := v_coupon_res->>'code';
      v_discount := coalesce((v_coupon_res->>'discount_bdt')::numeric, 0);
      update public.mc_coupons set used_count = used_count + 1 where code = v_applied_coupon;
    end if;
  end if;

  if lower(v_district) like '%dhaka%' and lower(v_district) not like '%outside%' then
    v_delivery := coalesce(v_settings.delivery_charge_dhaka, 80);
  else
    v_delivery := coalesce(v_settings.delivery_charge_outside, 140);
  end if;
  if coalesce(v_settings.free_shipping_threshold, 0) > 0 and (v_subtotal - v_discount) >= v_settings.free_shipping_threshold then
    v_delivery := 0;
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_delivery);
  v_pay_status := case when v_method = 'COD' then 'unpaid' else 'pending_verification' end;
  v_order_num := 'MC-' || to_char(timezone('utc', now()), 'YYYY') || '-' || lpad((floor(random() * 900000) + 100000)::text, 6, '0');

  insert into public.mc_orders (
    order_number, customer_name, customer_phone, customer_phone_digits, customer_email,
    address, district, thana, customer_note, items, subtotal_bdt, discount_bdt, coupon_code,
    delivery_charge_bdt, total_bdt, advance_paid_bdt, payment_method, payment_status,
    transaction_id, sender_phone, order_status, estimated_delivery
  )
  values (
    v_order_num, left(v_name, 120), left(v_phone, 30), v_digits, left(trim(coalesce(p_customer_email, '')), 120),
    left(v_addr, 400), left(v_district, 80), left(trim(coalesce(p_thana, '')), 80), left(trim(coalesce(p_customer_note, '')), 400),
    v_clean_items, v_subtotal, v_discount, v_applied_coupon, v_delivery, v_total,
    case when v_method = 'COD' then 0 else v_total end,
    v_method,
    v_pay_status,
    case when v_method = 'COD' then 'COD-' || v_order_num else left(trim(p_transaction_id), 64) end,
    case when v_method = 'COD' then left(v_phone, 30) else left(trim(p_sender_phone), 30) end,
    'Pending',
    case when lower(v_district) like '%dhaka%' and lower(v_district) not like '%outside%' then '1–2 Business Days' else '2–4 Business Days' end
  )
  returning * into v_order_row;

  insert into public.mc_analytics (date, orders_count) values (current_date, 1)
    on conflict (date) do update set orders_count = public.mc_analytics.orders_count + 1, updated_at = timezone('utc', now());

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
    'payment_status', v_order_row.payment_status,
    'transaction_id', v_order_row.transaction_id,
    'sender_phone', v_order_row.sender_phone,
    'order_status', v_order_row.order_status,
    'estimated_delivery', v_order_row.estimated_delivery,
    'created_at', v_order_row.created_at
  );
end;
$function$;

-- 9. UPGRADE ORDER TRACKING RPC (includes payment status + courier tracking)
CREATE OR REPLACE FUNCTION public.mc_track_order(p_order_number text, p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_num text := upper(trim(coalesce(p_order_number, '')));
  v_phone_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_o public.mc_orders%rowtype;
begin
  if v_num = '' or length(v_phone_digits) < 6 then
    return jsonb_build_object('found', false, 'message', 'Provide both your Order Number and mobile number.');
  end if;
  select * into v_o from public.mc_orders
  where order_number = v_num and right(customer_phone_digits, 6) = right(v_phone_digits, 6)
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
      'payment_status', v_o.payment_status,
      'courier_name', v_o.courier_name,
      'tracking_code', v_o.tracking_code,
      'order_status', v_o.order_status,
      'estimated_delivery', v_o.estimated_delivery,
      'created_at', v_o.created_at,
      'updated_at', v_o.updated_at
    )
  );
end;
$function$;
