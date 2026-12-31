import { NextResponse } from "next/server";
import { requireMcAdmin } from "@/lib/supabase/server";

/**
 * Restores a previously exported Muslim Corner JSON backup onto ANY fresh
 * Supabase project after running schema migrations (001 + 003).
 */
export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  try {
    const body = await req.json();
    const tables = body?.tables;
    if (!tables || typeof tables !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid backup JSON format (missing `tables` object)." },
        { status: 400 }
      );
    }

    const supabase = admin.supabase;
    const summary: Record<string, number> = {};

    const upsertTable = async (name: string, rows: unknown[], onConflict: string) => {
      if (!Array.isArray(rows) || rows.length === 0) {
        summary[name] = 0;
        return;
      }
      const { error } = await supabase.from(name).upsert(rows, { onConflict });
      if (error) throw new Error(`${name}: ${error.message}`);
      summary[name] = rows.length;
    };

    await upsertTable("mc_settings", tables.mc_settings || [], "id");
    await upsertTable("mc_categories", tables.mc_categories || [], "id");
    await upsertTable("mc_oasis_regions", tables.mc_oasis_regions || [], "id");
    await upsertTable("mc_products", tables.mc_products || [], "id");
    await upsertTable("mc_product_variants", tables.mc_product_variants || [], "id");
    await upsertTable("mc_gift_presets", tables.mc_gift_presets || [], "id");
    await upsertTable("mc_coupons", tables.mc_coupons || [], "code");
    await upsertTable("mc_orders", tables.mc_orders || [], "order_number");
    await upsertTable("mc_customer_profiles", tables.mc_customer_profiles || [], "user_id");
    await upsertTable("mc_analytics", tables.mc_analytics || [], "date");

    return NextResponse.json({
      success: true,
      restored: summary,
      message: "Backup restored cleanly into Supabase.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Restore failed.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
