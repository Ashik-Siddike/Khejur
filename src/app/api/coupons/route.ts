import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMcAdmin } from "@/lib/supabase/server";

const CouponSchema = z.object({
  id: z.number().int().optional(),
  code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
  discount_type: z.enum(["fixed", "percent"]),
  discount_value: z.number().positive().max(100000),
  min_order_bdt: z.number().min(0).default(0),
  max_discount_bdt: z.number().positive().nullable().optional(),
  usage_limit: z.number().int().positive().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  description: z.string().max(200).optional().default(""),
  is_active: z.boolean().optional().default(true),
});

export async function GET() {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const { data, error } = await admin.supabase
    .from("mc_coupons")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, coupons: data || [] });
}

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = CouponSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid coupon." },
      { status: 400 }
    );
  }
  const { id: _ignore, ...payload } = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_coupons")
    .insert({
      ...payload,
      starts_at: payload.starts_at || null,
      expires_at: payload.expires_at || null,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, coupon: data }, { status: 201 });
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = CouponSchema.safeParse(await req.json());
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ success: false, error: "Valid coupon id & fields required." }, { status: 400 });
  }
  const { id, ...updates } = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_coupons")
    .update({
      ...updates,
      starts_at: updates.starts_at || null,
      expires_at: updates.expires_at || null,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, coupon: data });
}

export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ success: false, error: "Coupon id required." }, { status: 400 });
  const { error } = await admin.supabase.from("mc_coupons").delete().eq("id", Number(id));
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
