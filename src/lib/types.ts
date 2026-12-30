import type { DateVariety, OasisRegion } from "@/lib/datesData";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "COD" | "BKASH" | "NAGAD" | "ROCKET";

export interface StoreSettings {
  id: number;
  brand_name: string;
  whatsapp_number: string;
  messenger_page_id: string;
  bkash_number: string;
  nagad_number: string;
  rocket_number: string;
  delivery_charge_dhaka: number;
  delivery_charge_outside: number;
  free_shipping_threshold: number;
  show_announcement: boolean;
  announcement_text_en: string;
  announcement_text_bn: string;
  stock_urgency_text: string;
  facebook_page_url: string;
  instagram_url: string;
  facebook_pixel_id: string;
  tiktok_pixel_id: string;
  footer_phone: string;
  footer_email: string;
  footer_address: string;
  footer_copyright: string;
}

export interface ProductRecord extends DateVariety {
  nameBn?: string | null;
  storyBn?: string | null;
  originalPriceBdt?: number | null;
  stockQty: number;
  isActive: boolean;
  isFeatured: boolean;
  imageUrl?: string | null;
  galleryUrls?: string[];
  sortOrder: number;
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
  expires_at: string | null;
  description: string;
  is_active: boolean;
}

export interface OrderLineItem {
  kind: "product" | "gift";
  id: string;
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
  transaction_id?: string;
  sender_phone?: string;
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
  nagad_number: "",
  rocket_number: "",
  delivery_charge_dhaka: 80,
  delivery_charge_outside: 140,
  free_shipping_threshold: 3500,
  show_announcement: false,
  announcement_text_en: "Fresh seasonal harvest · Free Dhaka delivery over ৳3,500",
  announcement_text_bn: "নতুন মৌসুমের খেজুর · ৩,৫০০৳+ অর্ডারে ঢাকায় ফ্রি ডেলিভারি",
  stock_urgency_text: "",
  facebook_page_url: "",
  instagram_url: "",
  facebook_pixel_id: "",
  tiktok_pixel_id: "",
  footer_phone: "+880 1700-000000",
  footer_email: "hello@muslimcorner.example",
  footer_address: "Dhaka, Bangladesh",
  footer_copyright: "© 2026 Muslim Corner. All rights reserved.",
};
