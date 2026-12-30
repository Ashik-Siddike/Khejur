import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

/**
 * Privacy-safe public order tracking.
 * Requires BOTH Order Number + phone digits (prevents dumping all customer records!).
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("order")?.trim() || "";
  const phone = searchParams.get("phone")?.trim() || "";

  if (!orderNumber || !phone) {
    return NextResponse.json(
      {
        success: false,
        found: false,
        message: "Please enter both your Order Number and mobile phone number.",
      },
      { status: 400 }
    );
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, found: false, message: "Tracking service temporarily offline." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.rpc("mc_track_order", {
    p_order_number: orderNumber,
    p_phone: phone,
  });

  if (error) {
    return NextResponse.json(
      { success: false, found: false, message: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, ...data });
}
