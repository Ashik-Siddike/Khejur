import { DATE_VARIETIES, GIFT_PRESETS, OASIS_REGIONS } from "@/lib/datesData";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import {
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_STORE_SETTINGS,
  type CategoryRecord,
  type GiftPresetRecord,
  type OasisRegionRecord,
  type ProductRecord,
  type ProductVariantRecord,
  type SectionVisibility,
  type StoreSettings,
  type StorefrontPayload,
} from "@/lib/types";

export const DEFAULT_CATEGORIES: CategoryRecord[] = [
  {
    id: "sacred",
    nameEn: "Madinah Origins",
    nameBn: "মদিনার ঐতিহ্যবাহী",
    descriptionEn: "Revered harvests from the orchards of Al-Madinah.",
    descriptionBn: "মদিনা মুনাওয়ারার বরকতময় বাগান থেকে সংগৃহীত খেজুর।",
    imageUrl: null,
    isVisible: true,
    sortOrder: 1,
  },
  {
    id: "royal",
    nameEn: "Royal Table",
    nameBn: "রাজকীয় সংগ্রহ",
    descriptionEn: "Large, celebratory dates prized for gifting and gatherings.",
    descriptionBn: "আপ্যায়ন ও উপহারের জন্য বড় আকারের রাজকীয় খেজুর।",
    imageUrl: null,
    isVisible: true,
    sortOrder: 2,
  },
  {
    id: "soft",
    nameEn: "Soft & Melting",
    nameBn: "নরম ও রসালো",
    descriptionEn: "Silky Rutab and honey-soft varieties that melt on the palate.",
    descriptionBn: "মুখে নিতেই গলে যাওয়া কোমল ও মধুর খেজুর।",
    imageUrl: null,
    isVisible: true,
    sortOrder: 3,
  },
  {
    id: "everyday",
    nameEn: "Everyday",
    nameBn: "প্রতিদিনের জন্য",
    descriptionEn: "Wholesome, lightly sweet daily staples for family Iftar.",
    descriptionBn: "পরিবারের প্রতিদিনের ইফতার ও নাশতার জন্য পরিমিত মিষ্টি খেজুর।",
    imageUrl: null,
    isVisible: true,
    sortOrder: 4,
  },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbCategory(row: any): CategoryRecord {
  return {
    id: row.id,
    nameEn: row.name_en,
    nameBn: row.name_bn ?? "",
    descriptionEn: row.description_en ?? "",
    descriptionBn: row.description_bn ?? "",
    imageUrl: row.image_url ?? null,
    isVisible: Boolean(row.is_visible ?? true),
    sortOrder: Number(row.sort_order ?? 100),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbVariant(row: any): ProductVariantRecord {
  return {
    id: row.id,
    productId: row.product_id,
    label: row.label,
    sku: row.sku ?? "",
    priceBdt: Number(row.price_bdt ?? 0),
    comparePriceBdt: row.compare_price_bdt != null ? Number(row.compare_price_bdt) : null,
    stockQty: Number(row.stock_qty ?? 0),
    isDefault: Boolean(row.is_default),
    isActive: Boolean(row.is_active ?? true),
    sortOrder: Number(row.sort_order ?? 100),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbProduct(row: any, variants?: ProductVariantRecord[]): ProductRecord {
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
    categorySortOrder: Number(row.category_sort_order ?? row.sort_order ?? 100),
    variants: variants ?? [],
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

function normalizeSectionVisibility(raw: unknown): SectionVisibility {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    canopy: src.canopy !== false,
    ripening: src.ripening !== false,
    anatomy: src.anatomy !== false,
    oasis: src.oasis !== false,
    heritage: src.heritage !== false,
    iftar: src.iftar !== false,
    collection: src.collection !== false,
    pairing: src.pairing !== false,
    gifting: src.gifting !== false,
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
    low_stock_threshold: Number(row.low_stock_threshold ?? 10),
    show_floating_date: row.show_floating_date !== false,
    cod_enabled: row.cod_enabled !== false,
    bkash_enabled: row.bkash_enabled !== false,
    nagad_enabled: row.nagad_enabled !== false,
    rocket_enabled: row.rocket_enabled !== false,
    section_visibility: normalizeSectionVisibility(
      row.section_visibility ?? DEFAULT_SECTION_VISIBILITY
    ),
  };
}

export function getFallbackStorefront(): StorefrontPayload {
  return {
    source: "fallback",
    categories: DEFAULT_CATEGORIES,
    products: DATE_VARIETIES.map((v, i) => ({
      ...v,
      stockQty: 50,
      isActive: true,
      isFeatured: i < 3,
      sortOrder: i + 1,
      categorySortOrder: i + 1,
      variants: [],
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
 * Loads live catalog, categories, product variants & settings from Supabase.
 * Disaster-recovery guarantee: falls back gracefully to local seed data if
 * Supabase is unreachable so the storefront stays online 24/7.
 */
export async function loadStorefrontData(): Promise<StorefrontPayload> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return getFallbackStorefront();

  try {
    const [catRes, prodRes, varRes, giftRes, regRes, setRes] = await Promise.all([
      supabase
        .from("mc_categories")
        .select("*")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("mc_products")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
      supabase
        .from("mc_product_variants")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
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
    const variantMap = new Map<string, ProductVariantRecord[]>();
    if (!varRes.error && varRes.data) {
      for (const row of varRes.data) {
        const mapped = mapDbVariant(row);
        const list = variantMap.get(mapped.productId) ?? [];
        list.push(mapped);
        variantMap.set(mapped.productId, list);
      }
    }

    const categories =
      !catRes.error && catRes.data ? catRes.data.map(mapDbCategory) : fallback.categories;

    const products =
      prodRes.data && prodRes.data.length > 0
        ? prodRes.data.map((r) => mapDbProduct(r, variantMap.get(r.id) ?? []))
        : fallback.products;

    return {
      source: "supabase",
      categories,
      products,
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
