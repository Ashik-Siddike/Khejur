import { NextResponse } from "next/server";
import { requireMcAdmin } from "@/lib/supabase/server";

/**
 * Full portable JSON backup export (disaster-recovery / zero-lock-in guarantee!).
 * Includes categories, products, variants, gifts, regions, coupons, settings, orders & analytics.
 */
export async function GET() {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  const supabase = admin.supabase;
  const [categories, products, variants, gifts, regions, coupons, settings, orders, profiles, analytics] =
    await Promise.all([
      supabase.from("mc_categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("mc_products").select("*").order("sort_order", { ascending: true }),
      supabase.from("mc_product_variants").select("*").order("sort_order", { ascending: true }),
      supabase.from("mc_gift_presets").select("*").order("sort_order", { ascending: true }),
      supabase.from("mc_oasis_regions").select("*").order("sort_order", { ascending: true }),
      supabase.from("mc_coupons").select("*").order("id", { ascending: true }),
      supabase.from("mc_settings").select("*").eq("id", 1),
      supabase.from("mc_orders").select("*").order("created_at", { ascending: false }),
      supabase.from("mc_customer_profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("mc_analytics").select("*").order("date", { ascending: false }),
    ]);

  const snapshot = {
    schema_version: "2.0.0",
    brand: "Muslim Corner",
    exported_at: new Date().toISOString(),
    source_supabase_host: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    tables: {
      mc_categories: categories.data || [],
      mc_products: products.data || [],
      mc_product_variants: variants.data || [],
      mc_gift_presets: gifts.data || [],
      mc_oasis_regions: regions.data || [],
      mc_coupons: coupons.data || [],
      mc_settings: settings.data || [],
      mc_orders: orders.data || [],
      mc_customer_profiles: profiles.data || [],
      mc_analytics: analytics.data || [],
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="muslim-corner-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
