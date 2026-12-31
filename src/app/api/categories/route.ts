import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient, requireMcAdmin } from "@/lib/supabase/server";
import { DEFAULT_CATEGORIES, mapDbCategory } from "@/lib/storefrontData";

const CategorySchema = z.object({
  id: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Category slug must use lowercase letters, numbers, and hyphens only"),
  nameEn: z.string().trim().min(1, "English name is required").max(80),
  nameBn: z.string().trim().max(80).optional().default(""),
  descriptionEn: z.string().trim().max(300).optional().default(""),
  descriptionBn: z.string().trim().max(300).optional().default(""),
  imageUrl: z.string().trim().max(600).optional().nullable(),
  isVisible: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(10000).optional().default(100),
});

export async function GET(req: Request) {
  const includeAll = new URL(req.url).searchParams.get("all") === "1";

  if (includeAll) {
    const admin = await requireMcAdmin();
    if (!admin.authorized || !admin.supabase) {
      return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
    }
    const { data, error } = await admin.supabase
      .from("mc_categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, categories: (data || []).map(mapDbCategory) });
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json({ success: true, categories: DEFAULT_CATEGORIES });
  }
  const { data, error } = await supabase
    .from("mc_categories")
    .select("*")
    .eq("is_visible", true)
    .order("sort_order", { ascending: true });
  if (error) return NextResponse.json({ success: true, categories: DEFAULT_CATEGORIES });
  return NextResponse.json({ success: true, categories: (data || []).map(mapDbCategory) });
}

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = CategorySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid category data." },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_categories")
    .insert({
      id: d.id,
      name_en: d.nameEn,
      name_bn: d.nameBn,
      description_en: d.descriptionEn,
      description_bn: d.descriptionBn,
      image_url: d.imageUrl || null,
      is_visible: d.isVisible,
      sort_order: d.sortOrder,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, category: mapDbCategory(data) }, { status: 201 });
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
        .from("mc_categories")
        .update({ sort_order: i + 1 })
        .eq("id", String(body.orderedIds[i]));
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    const { data } = await admin.supabase
      .from("mc_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    return NextResponse.json({ success: true, categories: (data || []).map(mapDbCategory) });
  }

  const parsed = CategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid category data." },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_categories")
    .update({
      name_en: d.nameEn,
      name_bn: d.nameBn,
      description_en: d.descriptionEn,
      description_bn: d.descriptionBn,
      image_url: d.imageUrl || null,
      is_visible: d.isVisible,
      sort_order: d.sortOrder,
    })
    .eq("id", d.id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, category: mapDbCategory(data) });
}

export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Category id required." }, { status: 400 });

  const { count } = await admin.supabase
    .from("mc_products")
    .select("*", { count: "exact", head: true })
    .eq("category", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        success: false,
        error: `Cannot delete "${id}" because ${count} product(s) still belong to it. Reassign or hide the category instead.`,
      },
      { status: 409 }
    );
  }

  const { error } = await admin.supabase.from("mc_categories").delete().eq("id", id);
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, deletedId: id });
}
