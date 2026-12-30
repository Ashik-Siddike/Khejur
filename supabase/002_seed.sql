-- ==============================================================================
-- MUSLIM CORNER — Idempotent Starter Seed Data
-- Run this immediately after `supabase/001_schema.sql` on any fresh database.
-- Safe to re-run: uses ON CONFLICT DO UPDATE so no duplicates are created.
-- ==============================================================================

-- 1. Storefront & WhatsApp Settings (single row id = 1)
insert into public.mc_settings (
  id,
  brand_name,
  whatsapp_number,
  delivery_charge_dhaka,
  delivery_charge_outside,
  free_shipping_threshold,
  show_announcement,
  announcement_text_en,
  announcement_text_bn,
  footer_phone,
  footer_email,
  footer_address,
  footer_copyright
) values (
  1,
  'Muslim Corner',
  '+8801700000000',
  80,
  140,
  3500,
  false,
  'Fresh seasonal harvest · Free Dhaka delivery over ৳3,500',
  'নতুন মৌসুমের খেজুর · ৩,৫০০৳+ অর্ডারে ঢাকায় ফ্রি ডেলিভারি',
  '+880 1700-000000',
  'hello@muslimcorner.example',
  'Dhaka, Bangladesh',
  '© 2026 Muslim Corner. All rights reserved.'
) on conflict (id) do nothing;

-- 2. All 10 Curated Date Varieties
insert into public.mc_products (
  id, name, arabic, origin, region_tag, category, flavor_notes, texture,
  ripeness, gi_approx, fiber_g, potassium_mg, antioxidant, sweetness, chew,
  price_bdt, pack_weight, stock_qty, is_active, is_featured, badge,
  skin_hex, highlight_hex, accent_hex, pairing, story, sort_order
) values
('ajwa', 'Ajwa Al-Aliyah', 'عَجْوَة', 'Al-Madinah, KSA', 'Madinah', 'sacred',
 '["Prune","Dark Cocoa","Warm Earth"]'::jsonb, 'Fine, soft & matte-velvet', 'Tamr',
 '~55.9 (Low GL)', '6.5–7.0 g', '~652 mg', 'Exceptional', 3, 2,
 1450, '500 g', 40, true, true, 'Origin Verified*',
 '#2C1D17', '#553B2E', '#B88B4A', 'Lightly roasted cardamom Arabic qahwa',
 'Revered in Prophetic tradition and grown only in Madinah''s volcanic soil. Mildly sweet with extraordinary flavonoid density—best trusted from verified origin lots.', 1),

('medjool', 'Royal Medjool', 'مَجْهُول', 'Jordan Valley / Palestine', 'Levant', 'royal',
 '["Toffee Caramel","Wild Honey","Maple"]'::jsonb, 'Plump, succulent & chewy', 'Tamr',
 '~55', '6.7–8.0 g', '~696 mg', 'High', 5, 3,
 1650, '500 g', 35, true, true, 'House Reserve*',
 '#542412', '#8F4420', '#C87B2D', 'Toasted Marcona almonds & black tea',
 'Celebrated as the King of Dates for its generous jewel-like stature and lingering butter-caramel syrup—a centerpiece for Eid hospitality.', 2),

('sukkari', 'Golden Sukkari', 'سُكَّرِي', 'Al-Qassim, KSA', 'Al-Qassim', 'soft',
 '["Butterscotch","Honeycomb","Cream"]'::jsonb, 'Meltingly tender', 'Rutab',
 '~54', '6.0–7.0 g', '~600+ mg', 'High', 5, 1,
 1180, '500 g', 55, true, true, null,
 '#9F6020', '#DCA048', '#DC9B48', 'Unsweetened saffron qahwa & pistachio',
 'Sun-kissed in Al-Qassim until its golden flesh practically dissolves on the tongue. A beloved crowd favorite on family Iftar tables across Bangladesh.', 3),

('safawi', 'Safawi Kalmi', 'صَفَاوِي', 'Al-Madinah, KSA', 'Madinah', 'sacred',
 '["Clean Fig","Molasses","Raisin"]'::jsonb, 'Smooth, sleek & softly chewy', 'Tamr',
 '~52', '6.5 g', '~600+ mg', 'High', 4, 3,
 920, '500 g', 60, true, false, null,
 '#2F1D18', '#5B3B30', '#B56E42', 'Chilled spring water & roasted walnuts',
 'Sharing Ajwa''s dark Madinah lineage with a cleaner, rounder fruit sweetness and less fibrous bite—ideal for everyday Sunnah devotion.', 4),

('mabroom', 'Mabroom', 'مَبْرُوم', 'Al-Madinah, KSA', 'Madinah', 'sacred',
 '["Dry Caramel","Hazelnut","Bark"]'::jsonb, 'Slender, taut & pleasantly chewy', 'Tamr',
 '~50', '6.5 g', '~580+ mg', 'Moderate-High', 2, 5,
 1120, '500 g', 45, true, false, null,
 '#6D3A22', '#A4643E', '#C79361', 'Spiced ginger tea or dark espresso',
 'Long, architectural, and refined. For connoisseurs who prefer restrained sweetness and a graceful, wine-like chewy finish.', 5),

('anbara', 'Anbara Reserve', 'عَنْبَرَة', 'Al-Madinah, KSA', 'Madinah', 'royal',
 '["Velvet Honey","Dried Pear","Cedar"]'::jsonb, 'Meaty, plush & delicate', 'Tamr',
 '~50–55', '6.0 g', '~575 mg', 'High', 3, 2,
 1750, '500 g', 20, true, true, 'Limited Lot*',
 '#6E2E19', '#A64E2E', '#B88B4A', 'Aged oolong or plain rosewater qahwa',
 'One of Madinah''s rarest elongated harvests—large and velvety with calm, unhurried sweetness crafted for keepsake gifting.', 6),

('sagai', 'Two-Tone Sagai', 'صَقْعِي', 'Al-Qassim, KSA', 'Al-Qassim', 'royal',
 '["Light Butterscotch","Toasted Almond"]'::jsonb, 'Crisp golden tip, soft body', 'Tamr',
 '~44.6 (Low)', '4.5–5.0 g', '~550 mg', 'Moderate-High', 3, 4,
 1050, '500 g', 45, true, false, null,
 '#915524', '#DCB05B', '#E0BA68', 'Tahini drizzle & roasted sesame',
 'Unmistakably crowned with a pale golden collar and deep bronze body—two textures in a single bite and naturally among the lowest-GI luxury dates.', 7),

('khalas', 'Al-Ahsa Khalas', 'خَلَاص', 'Al-Ahsa Oasis, KSA', 'Al-Ahsa', 'soft',
 '["Buttery Caramel","Warm Brown Sugar"]'::jsonb, 'Supple, sticky-soft amber', 'Tamr',
 '~52–55', '7.0 g', '~600 mg', 'High', 4, 2,
 890, '500 g', 50, true, false, null,
 '#8C4D1E', '#C97E33', '#C87B2D', 'Cardamom Gulf gahwa',
 'The undisputed jewel of UNESCO-listed Al-Ahsa oasis, admired across the Gulf for silky caramel balance and polyphenol richness.', 8),

('mazafati', 'Bam Mazafati', 'مَضَافَتِي', 'Bam, Iran', 'Iran', 'soft',
 '["Dark Plum","Soft Molasses","Berry"]'::jsonb, 'High-moisture, ultra-silky', 'Rutab',
 '~50–55', '6.0 g', '~650 mg', 'Moderate-High', 4, 1,
 680, '600 g', 70, true, false, null,
 '#311E20', '#5C393B', '#8E5746', 'Chilled milk or plain Maghrib water',
 'A cherished Ramadan household staple in Bangladesh—lush, glossy, and chilled straight from cold-storage for instant Iftar comfort.', 9),

('zahidi', 'Golden Zahidi', 'زَاهِدِي', 'Mesopotamian Plains', 'Regional', 'everyday',
 '["Roasted Nut","Light Honey","Grain"]'::jsonb, 'Semi-dry, firm & clean', 'Tamr',
 '~45–50', '8.0 g', '~475 mg', 'Balanced', 2, 4,
 520, '1 kg', 80, true, false, null,
 '#A47E3E', '#CFB06A', '#C79361', 'Morning oats, baking & spiced chai',
 'Top dietary fiber per gram with understated sweetness—an honest, nourishing pantry date for year-round vitality.', 10)
on conflict (id) do update set
  name = excluded.name,
  arabic = excluded.arabic,
  origin = excluded.origin,
  region_tag = excluded.region_tag,
  category = excluded.category,
  flavor_notes = excluded.flavor_notes,
  texture = excluded.texture,
  ripeness = excluded.ripeness,
  gi_approx = excluded.gi_approx,
  fiber_g = excluded.fiber_g,
  potassium_mg = excluded.potassium_mg,
  antioxidant = excluded.antioxidant,
  sweetness = excluded.sweetness,
  chew = excluded.chew,
  pack_weight = excluded.pack_weight,
  badge = excluded.badge,
  skin_hex = excluded.skin_hex,
  highlight_hex = excluded.highlight_hex,
  accent_hex = excluded.accent_hex,
  pairing = excluded.pairing,
  story = excluded.story;

-- 3. Keepsake Gift Box Presets
insert into public.mc_gift_presets (
  id, name, subtitle, slots, default_ids, price_bdt, stock_qty, is_active, sort_order
) values
('tasting-flight', 'The Four-Oasis Flight', '4 contrasted textures in one embossed linen drawer', 4,
 '["ajwa","medjool","sukkari","sagai"]'::jsonb, 2850, 25, true, 1),
('madinah-sanctuary', 'Madinah Sacred Chest', 'Two revered Al-Madinah harvests, brass-foiled seal', 2,
 '["ajwa","anbara"]'::jsonb, 2490, 20, true, 2)
on conflict (id) do update set
  name = excluded.name,
  subtitle = excluded.subtitle,
  slots = excluded.slots,
  default_ids = excluded.default_ids;

-- 4. Arabian Oasis Regions
insert into public.mc_oasis_regions (
  id, name, arabic, subtitle, coordinates, soil, harvest_window, annual_yield,
  signature_varieties, story, surface_tint, horizon_tint, elevation_note, sort_order
) values
('madinah', 'Al-Madinah', 'الْمَدِينَة', 'Sacred volcanic-soil groves',
 '24.4672° N, 39.6112° E', 'Mineral-rich dark Harat volcanic earth over sweet groundwater',
 'June (Rothana) – October (Peak Jul–Aug)', '~343,000 tonnes · ~30,000 farms',
 '["Ajwa","Safawi","Mabroom","Anbara"]'::jsonb,
 'Home to the revered Ajwa of the Aliyah district. Dark basalt hills trap warmth while subterranean aquifers nourish groves tied directly to Prophetic tradition and daily hospitality.',
 '#8A4D2F', '#CFA273', '608 m above sea level', 1),

('alula', 'Al-Ula', 'الْعُلَا', 'Ancient sandstone canyon oasis',
 '26.6084° N, 37.9232° E', 'Alluvial valley silt flanked by towering iron-rich sandstone cliffs',
 'Mid-August – October (Peak Sept)', '~116,000–130,000 tonnes · 3–4M palms',
 '["Barni Al-Ula","Medjool","Anbara","Sifri"]'::jsonb,
 'Millions of palms shelter beneath dramatic red rock walls along ancient incense caravan routes. Gravity-fed channels sustain layered canopies where dates ripen in slow desert echoes.',
 '#A95B34', '#DFBA8D', '692 m canyon floor', 2),

('qassim', 'Al-Qassim', 'الْقَصِيم', 'Heartland of desert sweetness',
 '26.3592° N, 43.9818° E', 'Fine Najd desert sand warmed by fierce summer sun',
 'Late June – October (Peak August)', '~578,000+ tonnes · 10M+ palms',
 '["Sukkari","Sagai","Barhi","Khudri"]'::jsonb,
 'The undisputed capital of Arabian date volume. Intense dry days and cooling Najd nights concentrate golden butterscotch sugars inside every Sukkari crown.',
 '#BA7B42', '#E5C69A', '620 m Najd plateau', 3),

('alahsa', 'Al-Ahsa', 'الْأَحْسَاء', 'UNESCO oasis of flowing springs',
 '25.3800° N, 49.5888° E', 'Coastal-influenced loam fed by natural subterranean springs',
 'Late May – Early October', '~120,000–210,000 tonnes',
 '["Khalas","Shishi","Raziz","Khunaizi"]'::jsonb,
 'One of the oldest continuous palm oases on earth. Subtropical humidity near the Gulf gives Al-Ahsa Khalas dates their famously silky, buttery caramel body.',
 '#6E5A36', '#D8C097', '154 m coastal oasis', 4)
on conflict (id) do update set
  name = excluded.name,
  arabic = excluded.arabic,
  subtitle = excluded.subtitle,
  coordinates = excluded.coordinates,
  soil = excluded.soil,
  harvest_window = excluded.harvest_window,
  annual_yield = excluded.annual_yield,
  signature_varieties = excluded.signature_varieties,
  story = excluded.story;

-- 5. Starter Promo Coupons (editable & deletable from /admin!)
insert into public.mc_coupons (code, discount_type, discount_value, min_order_bdt, max_discount_bdt, description, is_active)
values
  ('RAMADAN200', 'fixed', 200, 1500, null, '৳200 off orders over ৳1,500', true),
  ('WELCOME10', 'percent', 10, 1000, 500, '10% off first Iftar box (up to ৳500)', true)
on conflict (code) do nothing;
