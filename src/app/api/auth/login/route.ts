import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, getSupabaseEnv } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json(
      { success: false, error: "Supabase env vars are not configured." },
      { status: 503 }
    );
  }

  try {
    const parsed = LoginSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email.trim(),
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { success: false, error: error?.message || "Invalid login credentials." },
        { status: 401 }
      );
    }

    // Verify allowlist membership immediately so non-admin users cannot enter /admin
    const { data: adminRow } = await supabase
      .from("mc_admin_users")
      .select("user_id, email, display_name, role")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!adminRow) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          error:
            "Signed in, but this account is not listed in mc_admin_users. Add your user_id in Supabase SQL Editor (see README.md).",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      admin: {
        userId: adminRow.user_id,
        email: adminRow.email,
        displayName: adminRow.display_name,
        role: adminRow.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication service error." },
      { status: 500 }
    );
  }
}
