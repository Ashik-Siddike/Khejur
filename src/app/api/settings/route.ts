import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient, requireMcAdmin } from "@/lib/supabase/server";
import { DEFAULT_SECTION_VISIBILITY, DEFAULT_STORE_SETTINGS } from "@/lib/types";
import { mapDbSettings } from "@/lib/storefrontData";

const SectionVisibilitySchema = z
  .object({
    canopy: z.boolean().default(true),
    ripening: z.boolean().default(true),
    anatomy: z.boolean().default(true),
    oasis: z.boolean().default(true),
    heritage: z.boolean().default(true),
    iftar: z.boolean().default(true),
    collection: z.boolean().default(true),
    pairing: z.boolean().default(true),
    gifting: z.boolean().default(true),
  })
  .default(DEFAULT_SECTION_VISIBILITY);

const SettingsSchema = z.object({
  brand_name: z.string().trim().min(1).max(80),
  whatsapp_number: z.string().trim().min(6).max(30),
  messenger_page_id: z.string().trim().max(120).optional().default(""),
  bkash_number: z.string().trim().max(40).optional().default(""),
  bkash_account_type: z.enum(["Personal", "Merchant", "Agent"]).optional().default("Personal"),
  nagad_number: z.string().trim().max(40).optional().default(""),
  rocket_number: z.string().trim().max(40).optional().default(""),
  payment_instructions_en: z.string().trim().max(400).optional().default(""),
  payment_instructions_bn: z.string().trim().max(400).optional().default(""),
  cod_enabled: z.boolean().optional().default(true),
  bkash_enabled: z.boolean().optional().default(true),
  nagad_enabled: z.boolean().optional().default(true),
  rocket_enabled: z.boolean().optional().default(true),
  delivery_charge_dhaka: z.number().min(0).max(5000),
  delivery_charge_outside: z.number().min(0).max(5000),
  free_shipping_threshold: z.number().min(0).max(100000),
  low_stock_threshold: z.number().int().min(0).max(500).optional().default(10),
  show_announcement: z.boolean().default(false),
  announcement_text_en: z.string().trim().max(240).optional().default(""),
  announcement_text_bn: z.string().trim().max(240).optional().default(""),
  stock_urgency_text: z.string().trim().max(200).optional().default(""),
  show_floating_date: z.boolean().optional().default(true),
  section_visibility: SectionVisibilitySchema.optional(),
  hero_tagline_en: z.string().trim().max(400).optional().default(""),
  hero_tagline_bn: z.string().trim().max(400).optional().default(""),
  site_meta_title: z.string().trim().max(140).optional().default(""),
  site_meta_description: z.string().trim().max(320).optional().default(""),
  facebook_page_url: z.string().trim().max(300).optional().default(""),
  instagram_url: z.string().trim().max(300).optional().default(""),
  facebook_pixel_id: z.string().trim().max(60).optional().default(""),
  tiktok_pixel_id: z.string().trim().max(60).optional().default(""),
  footer_phone: z.string().trim().max(60).optional().default(""),
  footer_email: z.string().trim().max(120).optional().default(""),
  footer_address: z.string().trim().max(240).optional().default(""),
  footer_copyright: z.string().trim().max(180).optional().default(""),
});

export async function GET() {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json({ success: true, source: "fallback", settings: DEFAULT_STORE_SETTINGS });
  }
  const { data } = await supabase.from("mc_settings").select("*").eq("id", 1).maybeSingle();
  return NextResponse.json({
    success: true,
    source: data ? "supabase" : "fallback",
    settings: data ? mapDbSettings(data) : DEFAULT_STORE_SETTINGS,
  });
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = SettingsSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid settings." },
      { status: 400 }
    );
  }
  const { data, error } = await admin.supabase
    .from("mc_settings")
    .upsert({ id: 1, ...parsed.data })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, settings: mapDbSettings(data) });
}

export async function POST(req: Request) {
  return PUT(req);
}
