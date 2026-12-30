import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient } from "@/lib/supabase/server";

const Schema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().positive(),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { valid: false, message: "Enter a valid coupon code." },
      { status: 400 }
    );
  }
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json(
      { valid: false, message: "Coupon validation is temporarily offline." },
      { status: 503 }
    );
  }
  const { data, error } = await supabase.rpc("mc_validate_coupon", {
    p_code: parsed.data.code,
    p_subtotal: parsed.data.subtotal,
  });
  if (error) {
    return NextResponse.json({ valid: false, message: error.message }, { status: 400 });
  }
  return NextResponse.json(data);
}
