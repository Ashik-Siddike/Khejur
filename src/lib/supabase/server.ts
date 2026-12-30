import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "";
  return { url, key, configured: Boolean(url && key) };
}

/**
 * Stateless public client for Server Components / ISR (no cookies read,
 * safe inside cached/revalidated pages).
 */
export function createSupabasePublicClient() {
  const { url, key, configured } = getSupabaseEnv();
  if (!configured) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Cookie-aware SSR client for API routes & authenticated admin actions.
 * Always uses the Publishable Key + caller's real JWT session cookie.
 */
export async function createSupabaseServerClient() {
  const { url, key, configured } = getSupabaseEnv();
  if (!configured) {
    throw new Error("Supabase is not configured. Check .env.local.");
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is disallowed;
          // Route Handlers handle session cookie refresh.
        }
      },
    },
  });
}

export interface AdminSessionResult {
  authorized: boolean;
  userId?: string;
  email?: string;
  role?: "owner" | "editor";
  displayName?: string;
  error?: string;
  supabase?: Awaited<ReturnType<typeof createSupabaseServerClient>>;
}

/**
 * Verifies real Supabase Auth session (never trusts user_metadata!)
 * AND checks membership in `public.mc_admin_users`.
 */
export async function requireMcAdmin(): Promise<AdminSessionResult> {
  const { configured } = getSupabaseEnv();
  if (!configured) {
    return { authorized: false, error: "Supabase environment is not configured." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { authorized: false, error: "Authentication required." };
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from("mc_admin_users")
    .select("user_id, email, display_name, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminErr || !adminRow) {
    return {
      authorized: false,
      error: "This account is not listed in mc_admin_users.",
    };
  }

  return {
    authorized: true,
    userId: adminRow.user_id,
    email: adminRow.email,
    displayName: adminRow.display_name,
    role: adminRow.role as "owner" | "editor",
    supabase,
  };
}
