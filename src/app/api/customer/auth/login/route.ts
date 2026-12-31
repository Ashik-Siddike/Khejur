import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(4, "Password is required."),
});

export async function POST(req: Request) {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ success: false, error: "Supabase is not configured." }, { status: 503 });
  }
  const parsed = LoginSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid email or password." },
      { status: 400 }
    );
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) {
    return NextResponse.json(
      { success: false, error: error?.message || "Invalid login credentials." },
      { status: 401 }
    );
  }
  const { data: profile } = await supabase
    .from("mc_customer_profiles")
    .select("*")
    .eq("user_id", data.user.id)
    .maybeSingle();

  return NextResponse.json({
    success: true,
    user: { id: data.user.id, email: data.user.email },
    profile: profile ?? null,
  });
}
