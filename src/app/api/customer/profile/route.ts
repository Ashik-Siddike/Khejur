import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

const ProfileSchema = z.object({
  full_name: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
  address: z.string().trim().max(400).optional().default(""),
  district: z.string().trim().max(80).optional().default("Dhaka"),
  thana: z.string().trim().max(80).optional().default(""),
  saved_location_label: z.string().trim().max(120).optional().default(""),
  saved_lat: z.number().min(-90).max(90).nullable().optional(),
  saved_lng: z.number().min(-180).max(180).nullable().optional(),
});

export async function GET() {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ authenticated: false });
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ authenticated: false });
  }

  const { data: profile } = await supabase
    .from("mc_customer_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    authenticated: true,
    user: { id: user.id, email: user.email || "" },
    profile: profile ?? {
      user_id: user.id,
      email: user.email || "",
      full_name: String(user.user_metadata?.full_name || ""),
      phone: String(user.user_metadata?.phone || ""),
      address: "",
      district: "Dhaka",
      thana: "",
      saved_location_label: "",
      saved_lat: null,
      saved_lng: null,
    },
  });
}

export async function PUT(req: Request) {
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
  const parsed = ProfileSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid profile details." },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const { data, error } = await supabase
    .from("mc_customer_profiles")
    .upsert(
      {
        user_id: user.id,
        email: user.email || "",
        full_name: d.full_name,
        phone: d.phone,
        address: d.address,
        district: d.district || "Dhaka",
        thana: d.thana,
        saved_location_label: d.saved_location_label,
        saved_lat: d.saved_lat ?? null,
        saved_lng: d.saved_lng ?? null,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
  return NextResponse.json({ success: true, profile: data });
}
