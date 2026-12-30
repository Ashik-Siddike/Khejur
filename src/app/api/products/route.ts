import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabasePublicClient,
  requireMcAdmin,
} from "@/lib/supabase/server";
import { mapDbProduct, getFallbackStorefront } from "@/lib/storefrontData";

const ProductSchema = z.object({
  id: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "ID must use lowercase letters, numbers, and hyphens only"),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional().nullable(),
  arabic: z.string().trim().max(60).optional().default(""),
  origin: z.string().trim().min(2).max(100),
  regionTag: z.string().trim().min(1).max(60),
  category: z.enum(["sacred", "royal", "soft", "everyday"]),
  flavorNotes: z.array(z.string().trim()).optional().default([]),
  texture: z.string().trim().max(120).optional().default(""),
  ripeness: z.enum(["Khalal", "Rutab", "Tamr"]).optional().default("Tamr"),
  giApprox: z.string().trim().max(40).optional().default("~55"),
  fiberG: z.string().trim().max(40).optional().default("6.5 g"),
  potassiumMg: z.string().trim().max(40).optional().default("~600 mg"),
  antioxidant: z
    .enum(["Exceptional", "High", "Moderate-High", "Balanced"])
    .optional()
    .default("High"),
  sweetness: z.number().int().min(1).max(5).optional().default(3),
  chew: z.number().int().min(1).max(5).optional().default(3),
  samplePriceBdt: z.number().min(0).max(100000),
  originalPriceBdt: z.number().min(0).max(100000).optional().nullable(),
  packWeight: z.string().trim().max(40).optional().default("500 g"),
  stockQty: z.number().int().min(0).max(100000).optional().default(50),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  badge: z.string().trim().max(60).optional().nullable(),
  skinHex: z.string().trim().max(16).optional().default("#4D2212"),
  highlightHex: z.string().trim().max(16).optional().default("#8B4221"),
  accentHex: z.string().trim().max(16).optional().default("#C87B2D"),
  imageUrl: z.string().trim().max(600).optional().nullable(),
  galleryUrls: z.array(z.string().trim()).optional().default([]),
  pairing: z.string().trim().max(240).optional().default(""),
  story: z.string().trim().max(1200).optional().default(""),
  storyBn: z.string().trim().max(1200).optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).optional().default(100),
});

function toDbPayload(data: z.infer<typeof ProductSchema>) {
  return {
    id: data.id,
    name: data.name,
    name_bn: data.nameBn || null,
    arabic: data.arabic,
    origin: data.origin,
    region_tag: data.regionTag,
    category: data.category,
    flavor_notes: data.flavorNotes,
    texture: data.texture,
    ripeness: data.ripeness,
    gi_approx: data.giApprox,
    fiber_g: data.fiberG,
    potassium_mg: data.potassiumMg,
    antioxidant: data.antioxidant,
    sweetness: data.sweetness,
    chew: data.chew,
    price_bdt: data.samplePriceBdt,
    original_price_bdt: data.originalPriceBdt ?? null,
    pack_weight: data.packWeight,
    stock_qty: data.stockQty,
    is_active: data.isActive,
    is_featured: data.isFeatured,
    badge: data.badge || null,
    skin_hex: data.skinHex,
    highlight_hex: data.highlightHex,
    accent_hex: data.accentHex,
    image_url: data.imageUrl || null,
    gallery_urls: data.galleryUrls,
    pairing: data.pairing,
    story: data.story,
    story_bn: data.storyBn || null,
    sort_order: data.sortOrder,
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeAll = searchParams.get("all") === "1";

  if (includeAll) {
    const admin = await requireMcAdmin();
    if (!admin.authorized || !admin.supabase) {
      return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
    }
    const { data, error } = await admin.supabase
      .from("mc_products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({
      success: true,
      products: (data || []).map(mapDbProduct),
    });
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json({
      success: true,
      source: "fallback",
      products: getFallbackStorefront().products,
    });
  }

  const { data, error } = await supabase
    .from("mc_products")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({
      success: true,
      source: "fallback",
      products: getFallbackStorefront().products,
    });
  }

  return NextResponse.json({
    success: true,
    source: "supabase",
    products: (data || []).map(mapDbProduct),
  });
}

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  try {
    const parsed = ProductSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid product data." },
        { status: 400 }
      );
    }

    const { data, error } = await admin.supabase
      .from("mc_products")
      .insert(toDbPayload(parsed.data))
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { success: true, product: mapDbProduct(data) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/products:", err);
    return NextResponse.json({ success: false, error: "Failed to create product." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Bulk reorder support (matches RAIB serial sorting!)
    if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
      for (let i = 0; i < body.orderedIds.length; i++) {
        const pid = String(body.orderedIds[i]);
        const { error } = await admin.supabase
          .from("mc_products")
          .update({ sort_order: i + 1 })
          .eq("id", pid);
        if (error) {
          return NextResponse.json({ success: false, error: error.message }, { status: 400 });
        }
      }
      const { data } = await admin.supabase
        .from("mc_products")
        .select("*")
        .order("sort_order", { ascending: true });
      return NextResponse.json({
        success: true,
        products: (data || []).map(mapDbProduct),
      });
    }

    const parsed = ProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid product data." },
        { status: 400 }
      );
    }

    const payload = toDbPayload(parsed.data);
    const { id, ...updates } = payload;

    const { data, error } = await admin.supabase
      .from("mc_products")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, product: mapDbProduct(data) });
  } catch (err) {
    console.error("PUT /api/products:", err);
    return NextResponse.json({ success: false, error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "Product id is required." }, { status: 400 });
  }

  const { error } = await admin.supabase.from("mc_products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, deletedId: id });
}
