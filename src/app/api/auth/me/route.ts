import { NextResponse } from "next/server";
import { requireMcAdmin } from "@/lib/supabase/server";

export async function GET() {
  const session = await requireMcAdmin();
  if (!session.authorized) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    admin: {
      userId: session.userId,
      email: session.email,
      displayName: session.displayName,
      role: session.role,
    },
  });
}
