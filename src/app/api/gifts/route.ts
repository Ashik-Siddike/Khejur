import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient, requireMcAdmin } from "@/lib/supabase/server";
import { getFallbackStorefront, mapDbGift } from "@/lib/storefrontData";

const GiftSchema = z.object({
  id: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional().nullable(),
  subtitle: z.string().trim().max(240).optional().default(""),
  slots: z.number().int().min(1).max(12).default(4),
  defaultIds: z.array(z.string().trim()).default([]),
  samplePriceBdt: z.number().min(0).max(200000),
  stockQty: z.number().int().min(0).max(10000).default(20),
  imageUrl: z.string().trim().max(600).optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10000).default(100),
});

export async function GET(req: Request) {
  const all = new URL(req.url).searchParams.get("all") === "1";
  if (all) {
    const admin = await requireMcAdmin();
    if (!admin.authorized || !admin.supabase) {
      return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
    }
    const { data, error } = await admin.supabase
      .from("mc_gift_presets")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, gifts: (data || []).map(mapDbGift) });
  }
  const supabase = createSupabasePublicClient();
  if (!supabase) return NextResponse.json({ success: true, gifts: getFallbackStorefront().gifts });
  const { data } = await supabase
    .from("mc_gift_presets")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  return NextResponse.json({
    success: true,
    gifts: data && data.length ? data.map(mapDbGift) : getFallbackStorefront().gifts,
  });
}

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = GiftSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid gift box." }, { status: 400 });
  }
  const d = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_gift_presets")
    .insert({
      id: d.id, name: d.name, name_bn: d.nameBn || null, subtitle: d.subtitle,
      slots: d.slots, default_ids: d.defaultIds, price_bdt: d.samplePriceBdt,
      stock_qty: d.stockQty, image_url: d.imageUrl || null, is_active: d.isActive, sort_order: d.sortOrder,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, gift: mapDbGift(data) }, { status: 201 });
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = GiftSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid gift box." }, { status: 400 });
  }
  const d = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_gift_presets")
    .update({
      name: d.name, name_bn: d.nameBn || null, subtitle: d.subtitle,
      slots: d.slots, default_ids: d.defaultIds, price_bdt: d.samplePriceBdt,
      stock_qty: d.stockQty, image_url: d.imageUrl || null, is_active: d.isActive, sort_order: d.sortOrder,
    })
    .eq("id", d.id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, gift: mapDbGift(data) });
}

export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Gift id required." }, { status: 400 });
  const { error } = await admin.supabase.from("mc_gift_presets").delete().eq("id", id);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
