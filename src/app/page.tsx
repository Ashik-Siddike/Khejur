import type { Metadata } from "next";
import { MuslimCornerExperience } from "@/components/MuslimCornerExperience";
import { loadStorefrontData } from "@/lib/storefrontData";

// Revalidate every 30s so admin edits reflect live without rebuilding!
export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await loadStorefrontData();
  const title =
    settings.site_meta_title?.trim() ||
    `${settings.brand_name} — From Dawn Palm to Maghrib Iftar`;
  const description =
    settings.site_meta_description?.trim() ||
    "A sensory storytelling flagship celebrating authentic Arabian dates (Phoenix dactylifera): interactive 3D ripening & cultivars, desert oasis terroir, sacred heritage, and curated collections.";
  return { title, description };
}

export default async function HomePage() {
  const storefront = await loadStorefrontData();
  return <MuslimCornerExperience storefront={storefront} />;
}
