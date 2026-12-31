import type { DateVariety, OasisRegion } from "@/lib/datesData";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "COD" | "BKASH" | "NAGAD" | "ROCKET";

export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "refunded";

export interface SectionVisibility {
  canopy: boolean;
  ripening: boolean;
  anatomy: boolean;
  oasis: boolean;
  heritage: boolean;
  iftar: boolean;
  collection: boolean;
  pairing: boolean;
  gifting: boolean;
}

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  canopy: true,
  ripening: true,
  anatomy: true,
  oasis: true,
  heritage: true,
  iftar: true,
  collection: true,
  pairing: true,
  gifting: true,
};

export interface CategoryRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  imageUrl?: string | null;
  isVisible: boolean;
  sortOrder: number;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  label: string;
  sku: string;
  priceBdt: number;
  comparePriceBdt?: number | null;
  stockQty: number;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface StoreSettings {
  id: number;
  brand_name: string;
  whatsapp_number: string;
  messenger_page_id: string;
  bkash_number: string;
  bkash_account_type: string;
  nagad_number: string;
  rocket_number: string;
  payment_instructions_en: string;
  payment_instructions_bn: string;
  cod_enabled: boolean;
  bkash_enabled: boolean;
  nagad_enabled: boolean;
  rocket_enabled: boolean;
  delivery_charge_dhaka: number;
  delivery_charge_outside: number;
  free_shipping_threshold: number;
  low_stock_threshold: number;
  show_announcement: boolean;
  announcement_text_en: string;
  announcement_text_bn: string;
  stock_urgency_text: string;
  show_floating_date: boolean;
  section_visibility: SectionVisibility;
  hero_tagline_en: string;
  hero_tagline_bn: string;
  site_meta_title: string;
  site_meta_description: string;
  facebook_page_url: string;
  instagram_url: string;
  facebook_pixel_id: string;
  tiktok_pixel_id: string;
  footer_phone: string;
  footer_email: string;
  footer_address: string;
  footer_copyright: string;
}

export interface ProductRecord extends Omit<DateVariety, "category"> {
  category: string;
  nameBn?: string | null;
  storyBn?: string | null;
  originalPriceBdt?: number | null;
  stockQty: number;
  isActive: boolean;
  isFeatured: boolean;
  imageUrl?: string | null;
  galleryUrls?: string[];
  sortOrder: number;
  categorySortOrder: number;
  variants?: ProductVariantRecord[];
}

export interface GiftPresetRecord {
  id: string;
  name: string;
  nameBn?: string | null;
  subtitle: string;
  slots: number;
  defaultIds: string[];
  samplePriceBdt: number;
  stockQty: number;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface OasisRegionRecord extends OasisRegion {
  imageUrl?: string | null;
  sortOrder: number;
}

export interface CouponRecord {
  id: number;
  code: string;
  discount_type: "fixed" | "percent";
  discount_value: number;
  min_order_bdt: number;
  max_discount_bdt: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  description: string;
  is_active: boolean;
}

export interface OrderLineItem {
  kind: "product" | "gift";
  id: string;
  variant_id?: string | null;
  variant_label?: string | null;
  name: string;
  subtitle: string;
  unit_price_bdt: number;
  qty: number;
  line_total_bdt: number;
}

export interface OrderRecord {
  id?: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  address?: string;
  district: string;
  thana?: string;
  customer_note?: string;
  items: OrderLineItem[];
  subtotal_bdt: number;
  discount_bdt: number;
  coupon_code?: string | null;
  delivery_charge_bdt: number;
  total_bdt: number;
  advance_paid_bdt?: number;
  payment_method: PaymentMethod;
  payment_status?: PaymentStatus;
  payment_verified_at?: string | null;
  transaction_id?: string;
  sender_phone?: string;
  courier_name?: string;
  tracking_code?: string;
  order_status: OrderStatus;
  estimated_delivery: string;
  whatsapp_clicked?: boolean;
  admin_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface AnalyticsRow {
  date: string;
  page_views: number;
  whatsapp_clicks: number;
  orders_count: number;
}

export interface StorefrontPayload {
  source: "supabase" | "fallback";
  categories: CategoryRecord[];
  products: ProductRecord[];
  gifts: GiftPresetRecord[];
  regions: OasisRegionRecord[];
  settings: StoreSettings;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  brand_name: "Muslim Corner",
  whatsapp_number: process.env.NEXT_PUBLIC_WHATSAPP_FALLBACK || "+8801700000000",
  messenger_page_id: "",
  bkash_number: "",
  bkash_account_type: "Personal",
  nagad_number: "",
  rocket_number: "",
  payment_instructions_en: "",
  payment_instructions_bn: "",
  cod_enabled: true,
  bkash_enabled: true,
  nagad_enabled: true,
  rocket_enabled: true,
  delivery_charge_dhaka: 80,
  delivery_charge_outside: 140,
  free_shipping_threshold: 3500,
  low_stock_threshold: 10,
  show_announcement: false,
  announcement_text_en: "Fresh seasonal harvest · Free Dhaka delivery over ৳3,500",
  announcement_text_bn: "নতুন মৌসুমের খেজুর · ৩,৫০০৳+ অর্ডারে ঢাকায় ফ্রি ডেলিভারি",
  stock_urgency_text: "",
  show_floating_date: true,
  section_visibility: { ...DEFAULT_SECTION_VISIBILITY },
  hero_tagline_en: "",
  hero_tagline_bn: "",
  site_meta_title: "",
  site_meta_description: "",
  facebook_page_url: "",
  instagram_url: "",
  facebook_pixel_id: "",
  tiktok_pixel_id: "",
  footer_phone: "+880 1700-000000",
  footer_email: "hello@muslimcorner.example",
  footer_address: "Dhaka, Bangladesh",
  footer_copyright: "© 2026 Muslim Corner. All rights reserved.",
};
