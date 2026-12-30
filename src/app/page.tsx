import { MuslimCornerExperience } from "@/components/MuslimCornerExperience";
import { loadStorefrontData } from "@/lib/storefrontData";

// Revalidate every 30s so admin edits reflect live without rebuilding!
export const revalidate = 30;

export default async function HomePage() {
  const storefront = await loadStorefrontData();
  return <MuslimCornerExperience storefront={storefront} />;
}
