-- Muslim Corner — Customer Accounts & Saved Location/Order History (004)
-- Strictly separated from mc_admin_users: customers can ONLY read/update their own profile & orders.

-- 1. CUSTOMER PROFILES (saved delivery details + optional saved Iftar GPS location)
CREATE TABLE IF NOT EXISTS public.mc_customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT 'Dhaka',
  thana text NOT NULL DEFAULT '',
  saved_location_label text NOT NULL DEFAULT '',
  saved_lat double precision,
  saved_lng double precision,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS mc_customer_profiles_set_updated_at ON public.mc_customer_profiles;
CREATE TRIGGER mc_customer_profiles_set_updated_at
  BEFORE UPDATE ON public.mc_customer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.mc_set_updated_at();

ALTER TABLE public.mc_customer_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mc_customer_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.mc_customer_profiles TO authenticated;

DROP POLICY IF EXISTS mc_customer_profiles_self_select ON public.mc_customer_profiles;
CREATE POLICY mc_customer_profiles_self_select ON public.mc_customer_profiles
  FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR EXISTS (SELECT 1 FROM public.mc_admin_users a WHERE a.user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS mc_customer_profiles_self_insert ON public.mc_customer_profiles;
CREATE POLICY mc_customer_profiles_self_insert ON public.mc_customer_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS mc_customer_profiles_self_update ON public.mc_customer_profiles;
CREATE POLICY mc_customer_profiles_self_update ON public.mc_customer_profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- 2. LINK ORDERS TO OPTIONAL SIGNED-IN CUSTOMER (nullable keeps Guest Checkout 100% intact)
ALTER TABLE public.mc_orders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS mc_orders_user_id_idx
  ON public.mc_orders (user_id, created_at DESC);

DROP POLICY IF EXISTS mc_orders_customer_self_select ON public.mc_orders;
CREATE POLICY mc_orders_customer_self_select ON public.mc_orders
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- 3. UPGRADE mc_create_order TO READ VERIFIED auth.uid() & AUTO-SAVE CUSTOMER PROFILE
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
  v_uid uuid := auth.uid();
  v_name text := trim(coalesce(p_customer_name, ''));
  v_phone text := trim(coalesce(p_customer_phone, ''));
  v_digits text := regexp_replace(coalesce(p_customer_phone, ''), '\D', '', 'g');
  v_addr text := trim(coalesce(p_address, ''));
  v_district text := coalesce(nullif(trim(p_district), ''), 'Dhaka');
  v_thana text := trim(coalesce(p_thana, ''));
  v_email text := trim(coalesce(p_customer_email, ''));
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
    user_id, order_number, customer_name, customer_phone, customer_phone_digits, customer_email,
    address, district, thana, customer_note, items, subtotal_bdt, discount_bdt, coupon_code,
    delivery_charge_bdt, total_bdt, advance_paid_bdt, payment_method, payment_status,
    transaction_id, sender_phone, order_status, estimated_delivery
  )
  values (
    v_uid, v_order_num, left(v_name, 120), left(v_phone, 30), v_digits, left(v_email, 120),
    left(v_addr, 400), left(v_district, 80), left(v_thana, 80), left(trim(coalesce(p_customer_note, '')), 400),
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

  -- Auto-save signed-in customer's latest delivery details for next checkout!
  if v_uid is not null then
    insert into public.mc_customer_profiles (user_id, email, full_name, phone, address, district, thana)
    values (v_uid, left(v_email, 120), left(v_name, 120), left(v_phone, 30), left(v_addr, 400), left(v_district, 80), left(v_thana, 80))
    on conflict (user_id) do update set
      full_name = excluded.full_name,
      phone = excluded.phone,
      address = excluded.address,
      district = excluded.district,
      thana = excluded.thana,
      email = case when excluded.email <> '' then excluded.email else public.mc_customer_profiles.email end,
      updated_at = timezone('utc', now());
  end if;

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
