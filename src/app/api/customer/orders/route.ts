import { NextResponse } from "next/server";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

export async function GET() {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ success: false, error: "Supabase is not configured." }, { status: 503 });
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) {
    return NextResponse.json({ success: false, error: "Sign in required." }, { status: 401 });
  }

  // Strictly returns ONLY orders belonging to auth.uid() (reinforced by Postgres RLS!)
  const { data, error } = await supabase
    .from("mc_orders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, orders: data || [] });
}
