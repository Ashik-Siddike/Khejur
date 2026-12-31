import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(120),
  phone: z.string().trim().min(10, "Enter a valid mobile number.").max(25),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

export async function POST(req: Request) {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ success: false, error: "Supabase is not configured." }, { status: 503 });
  }
  const parsed = RegisterSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid sign-up details." },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      data: {
        full_name: d.fullName,
        phone: d.phone,
      },
    },
  });

  if (error || !data.user) {
    return NextResponse.json(
      { success: false, error: error?.message || "Could not create account." },
      { status: 400 }
    );
  }

  // If session is active (email confirmation disabled), immediately initialize saved profile row
  if (data.session) {
    await supabase.from("mc_customer_profiles").upsert(
      {
        user_id: data.user.id,
        email: d.email,
        full_name: d.fullName,
        phone: d.phone,
        district: "Dhaka",
      },
      { onConflict: "user_id" }
    );
    return NextResponse.json({
      success: true,
      needsEmailConfirm: false,
      user: { id: data.user.id, email: data.user.email },
    });
  }

  return NextResponse.json({
    success: true,
    needsEmailConfirm: true,
    message: "Account created! Please check your email inbox to confirm your account, then sign in.",
  });
}
