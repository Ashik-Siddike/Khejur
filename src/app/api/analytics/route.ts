import { NextResponse } from "next/server";
import { createSupabasePublicClient, requireMcAdmin } from "@/lib/supabase/server";

// PUBLIC: fire-and-forget anonymous metric increment
export async function POST(req: Request) {
  const supabase = createSupabasePublicClient();
  if (!supabase) return NextResponse.json({ success: false });

  try {
    const body = await req.json().catch(() => ({}));
    const metric = body?.metric === "whatsapp_clicks" ? "whatsapp_clicks" : "page_views";
    await supabase.rpc("mc_increment_analytics", { p_metric: metric });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false });
  }
}

// ADMIN ONLY: read daily analytics summary
export async function GET() {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("mc_analytics")
    .select("*")
    .order("date", { ascending: false })
    .limit(60);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  const rows = data || [];
  const today = new Date().toISOString().slice(0, 10);
  const todayRow = rows.find((r) => r.date === today);

  return NextResponse.json({
    success: true,
    rows,
    totals: {
      totalViews: rows.reduce((s, r) => s + (r.page_views || 0), 0),
      todayViews: todayRow?.page_views || 0,
      totalWhatsappClicks: rows.reduce((s, r) => s + (r.whatsapp_clicks || 0), 0),
      totalTrackedOrders: rows.reduce((s, r) => s + (r.orders_count || 0), 0),
    },
  });
}
