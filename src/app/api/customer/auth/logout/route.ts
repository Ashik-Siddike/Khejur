import { NextResponse } from "next/server";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

export async function POST() {
  if (getSupabaseEnv().configured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  return NextResponse.json({ success: true });
}
