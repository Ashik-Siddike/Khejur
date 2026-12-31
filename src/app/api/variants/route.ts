import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMcAdmin } from "@/lib/supabase/server";
import { mapDbVariant } from "@/lib/storefrontData";

const VariantSchema = z.object({
  id: z.string().uuid().optional(),
  productId: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1, "Weight/size label is required").max(60),
  sku: z.string().trim().max(60).optional().default(""),
  priceBdt: z.number().min(0).max(200000),
  comparePriceBdt: z.number().min(0).max(200000).nullable().optional(),
  stockQty: z.number().int().min(0).max(100000).optional().default(25),
  isDefault: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(10000).optional().default(100),
});

export async function GET(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const productId = new URL(req.url).searchParams.get("productId");
  let query = admin.supabase
    .from("mc_product_variants")
    .select("*")
    .order("sort_order", { ascending: true });
  if (productId) query = query.eq("product_id", productId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, variants: (data || []).map(mapDbVariant) });
}

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = VariantSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid variant data." },
      { status: 400 }
    );
  }
  const d = parsed.data;
  if (d.isDefault) {
    await admin.supabase
      .from("mc_product_variants")
      .update({ is_default: false })
      .eq("product_id", d.productId);
  }
  const { data, error } = await admin.supabase
    .from("mc_product_variants")
    .insert({
      product_id: d.productId,
      label: d.label,
      sku: d.sku,
      price_bdt: d.priceBdt,
      compare_price_bdt: d.comparePriceBdt ?? null,
      stock_qty: d.stockQty,
      is_default: d.isDefault,
      is_active: d.isActive,
      sort_order: d.sortOrder,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

  if (d.isDefault) {
    await admin.supabase
      .from("mc_products")
      .update({ pack_weight: d.label, price_bdt: d.priceBdt, original_price_bdt: d.comparePriceBdt ?? null })
      .eq("id", d.productId);
  }

  return NextResponse.json({ success: true, variant: mapDbVariant(data) }, { status: 201 });
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const body = await req.json();

  if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
    for (let i = 0; i < body.orderedIds.length; i++) {
      const { error } = await admin.supabase
        .from("mc_product_variants")
        .update({ sort_order: i + 1 })
        .eq("id", String(body.orderedIds[i]));
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  const parsed = VariantSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ success: false, error: "Valid variant id and fields required." }, { status: 400 });
  }
  const d = parsed.data;
  if (d.isDefault) {
    await admin.supabase
      .from("mc_product_variants")
      .update({ is_default: false })
      .eq("product_id", d.productId)
      .neq("id", d.id!);
  }
  const { data, error } = await admin.supabase
    .from("mc_product_variants")
    .update({
      label: d.label,
      sku: d.sku,
      price_bdt: d.priceBdt,
      compare_price_bdt: d.comparePriceBdt ?? null,
      stock_qty: d.stockQty,
      is_default: d.isDefault,
      is_active: d.isActive,
      sort_order: d.sortOrder,
    })
    .eq("id", d.id!)
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

  if (d.isDefault) {
    await admin.supabase
      .from("mc_products")
      .update({ pack_weight: d.label, price_bdt: d.priceBdt, original_price_bdt: d.comparePriceBdt ?? null })
      .eq("id", d.productId);
  }

  return NextResponse.json({ success: true, variant: mapDbVariant(data) });
}

export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Variant id required." }, { status: 400 });
  const { error } = await admin.supabase.from("mc_product_variants").delete().eq("id", id);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, deletedId: id });
}
