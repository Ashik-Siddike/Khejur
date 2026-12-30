import { DATE_VARIETIES, GIFT_PRESETS, OASIS_REGIONS } from "@/lib/datesData";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import {
  DEFAULT_STORE_SETTINGS,
  type GiftPresetRecord,
  type OasisRegionRecord,
  type ProductRecord,
  type StoreSettings,
  type StorefrontPayload,
} from "@/lib/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbProduct(row: any): ProductRecord {
  return {
    id: row.id,
    name: row.name,
    nameBn: row.name_bn,
    arabic: row.arabic ?? "",
    origin: row.origin,
    regionTag: row.region_tag,
    category: row.category,
    flavorNotes: Array.isArray(row.flavor_notes) ? row.flavor_notes : [],
    texture: row.texture ?? "",
    ripeness: row.ripeness,
    giApprox: row.gi_approx ?? "~55",
    fiberG: row.fiber_g ?? "6.5 g",
    potassiumMg: row.potassium_mg ?? "~600 mg",
    antioxidant: row.antioxidant ?? "High",
    sweetness: Number(row.sweetness ?? 3),
    chew: Number(row.chew ?? 3),
    samplePriceBdt: Number(row.price_bdt ?? 0),
    originalPriceBdt: row.original_price_bdt != null ? Number(row.original_price_bdt) : null,
    packWeight: row.pack_weight ?? "500 g",
    stockQty: Number(row.stock_qty ?? 0),
    isActive: Boolean(row.is_active),
    isFeatured: Boolean(row.is_featured),
    badge: row.badge ?? undefined,
    skinHex: row.skin_hex ?? "#4D2212",
    highlightHex: row.highlight_hex ?? "#8B4221",
    accentHex: row.accent_hex ?? "#C87B2D",
    imageUrl: row.image_url ?? null,
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
    pairing: row.pairing ?? "",
    story: row.story ?? "",
    storyBn: row.story_bn ?? null,
    sortOrder: Number(row.sort_order ?? 100),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbGift(row: any): GiftPresetRecord {
  return {
    id: row.id,
    name: row.name,
    nameBn: row.name_bn ?? null,
    subtitle: row.subtitle ?? "",
    slots: Number(row.slots ?? 4),
    defaultIds: Array.isArray(row.default_ids) ? row.default_ids : [],
    samplePriceBdt: Number(row.price_bdt ?? 0),
    stockQty: Number(row.stock_qty ?? 0),
    imageUrl: row.image_url ?? null,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 100),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbRegion(row: any): OasisRegionRecord {
  return {
    id: row.id,
    name: row.name,
    arabic: row.arabic ?? "",
    subtitle: row.subtitle ?? "",
    coordinates: row.coordinates ?? "",
    soil: row.soil ?? "",
    harvestWindow: row.harvest_window ?? "",
    annualYield: row.annual_yield ?? "",
    signatureVarieties: Array.isArray(row.signature_varieties) ? row.signature_varieties : [],
    story: row.story ?? "",
    surfaceTint: row.surface_tint ?? "#8A4D2F",
    horizonTint: row.horizon_tint ?? "#CFA273",
    elevationNote: row.elevation_note ?? "",
    imageUrl: row.image_url ?? null,
    sortOrder: Number(row.sort_order ?? 100),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbSettings(row: any): StoreSettings {
  if (!row) return DEFAULT_STORE_SETTINGS;
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...row,
    delivery_charge_dhaka: Number(row.delivery_charge_dhaka ?? 80),
    delivery_charge_outside: Number(row.delivery_charge_outside ?? 140),
    free_shipping_threshold: Number(row.free_shipping_threshold ?? 3500),
  };
}

export function getFallbackStorefront(): StorefrontPayload {
  return {
    source: "fallback",
    products: DATE_VARIETIES.map((v, i) => ({
      ...v,
      stockQty: 50,
      isActive: true,
      isFeatured: i < 3,
      sortOrder: i + 1,
    })),
    gifts: GIFT_PRESETS.map((g, i) => ({
      ...g,
      stockQty: 20,
      isActive: true,
      sortOrder: i + 1,
    })),
    regions: OASIS_REGIONS.map((r, i) => ({
      ...r,
      sortOrder: i + 1,
    })),
    settings: DEFAULT_STORE_SETTINGS,
  };
}

/**
 * Loads live catalog & settings from Supabase.
 * Disaster-recovery guarantee: if Supabase is ever unreachable, paused, or
 * unconfigured, gracefully falls back to local `datesData.ts` so the public
 * storefront stays live 24/7 with zero blank screen!
 */
export async function loadStorefrontData(): Promise<StorefrontPayload> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return getFallbackStorefront();

  try {
    const [prodRes, giftRes, regRes, setRes] = await Promise.all([
      supabase
        .from("mc_products")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("mc_gift_presets")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("mc_oasis_regions")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase.from("mc_settings").select("*").eq("id", 1).maybeSingle(),
    ]);

    if (prodRes.error) throw prodRes.error;

    const fallback = getFallbackStorefront();

    return {
      source: "supabase",
      products:
        prodRes.data && prodRes.data.length > 0
          ? prodRes.data.map(mapDbProduct)
          : fallback.products,
      gifts:
        giftRes.data && giftRes.data.length > 0
          ? giftRes.data.map(mapDbGift)
          : fallback.gifts,
      regions:
        regRes.data && regRes.data.length > 0
          ? regRes.data.map(mapDbRegion)
          : fallback.regions,
      settings: setRes.data ? mapDbSettings(setRes.data) : fallback.settings,
    };
  } catch (err) {
    console.warn("[Muslim Corner] Using offline fallback storefront catalog:", err);
    return getFallbackStorefront();
  }
}
