import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabasePublicClient, requireMcAdmin } from "@/lib/supabase/server";
import { getFallbackStorefront, mapDbRegion } from "@/lib/storefrontData";

const RegionSchema = z.object({
  id: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(100),
  arabic: z.string().trim().max(60).optional().default(""),
  subtitle: z.string().trim().max(160).optional().default(""),
  coordinates: z.string().trim().max(80).optional().default(""),
  soil: z.string().trim().max(240).optional().default(""),
  harvestWindow: z.string().trim().max(120).optional().default(""),
  annualYield: z.string().trim().max(120).optional().default(""),
  signatureVarieties: z.array(z.string().trim()).optional().default([]),
  story: z.string().trim().max(1200).optional().default(""),
  surfaceTint: z.string().trim().max(16).optional().default("#8A4D2F"),
  horizonTint: z.string().trim().max(16).optional().default("#CFA273"),
  elevationNote: z.string().trim().max(80).optional().default(""),
  imageUrl: z.string().trim().max(600).optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).optional().default(100),
});

export async function GET() {
  const supabase = createSupabasePublicClient();
  if (!supabase) return NextResponse.json({ success: true, regions: getFallbackStorefront().regions });
  const { data } = await supabase
    .from("mc_oasis_regions")
    .select("*")
    .order("sort_order", { ascending: true });
  return NextResponse.json({
    success: true,
    regions: data && data.length ? data.map(mapDbRegion) : getFallbackStorefront().regions,
  });
}

export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }
  const parsed = RegionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid region." }, { status: 400 });
  }
  const d = parsed.data;
  const { data, error } = await admin.supabase
    .from("mc_oasis_regions")
    .upsert({
      id: d.id, name: d.name, arabic: d.arabic, subtitle: d.subtitle,
      coordinates: d.coordinates, soil: d.soil, harvest_window: d.harvestWindow,
      annual_yield: d.annualYield, signature_varieties: d.signatureVarieties,
      story: d.story, surface_tint: d.surfaceTint, horizon_tint: d.horizonTint,
      elevation_note: d.elevationNote, image_url: d.imageUrl || null, sort_order: d.sortOrder,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, region: mapDbRegion(data) });
}
