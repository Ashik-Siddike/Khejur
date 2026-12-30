import { NextResponse } from "next/server";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

export async function POST() {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ success: true });
  }
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
