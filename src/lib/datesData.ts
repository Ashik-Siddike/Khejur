export type RipeningStageId = "hababouk" | "kimri" | "khalal" | "rutab" | "tamr";

export interface RipeningStage {
  id: RipeningStageId;
  dayStart: number;
  dayEnd: number;
  name: string;
  arabic: string;
  tagline: string;
  description: string;
  moisture: number;
  sugars: number;
  tannins: number;
  skinHex: string;
  highlightHex: string;
  pulpHex: string;
  wrinkleAmount: number;
  bloomAmount: number;
  scaleY: number;
  scaleXZ: number;
}

export const RIPENING_STAGES: RipeningStage[] = [
  {
    id: "hababouk",
    dayStart: 1,
    dayEnd: 28,
    name: "Hababouk",
    arabic: "حَبَابُوك",
    tagline: "First promise after spring pollination",
    description:
      "Tiny creamy-white pearls emerge along the golden spadix. Cells divide quietly in cool spring breezes before the desert heat awakens the grove.",
    moisture: 86,
    sugars: 8,
    tannins: 48,
    skinHex: "#E3DAC8",
    highlightHex: "#F1E8D5",
    pulpHex: "#D8CDB8",
    wrinkleAmount: 0.0,
    bloomAmount: 0.05,
    scaleY: 0.56,
    scaleXZ: 0.56,
  },
  {
    id: "kimri",
    dayStart: 29,
    dayEnd: 92,
    name: "Kimri",
    arabic: "كِمْرِي",
    tagline: "Green vigor & deep desert roots",
    description:
      "Solid apple-green and taut with moisture (~85%), rich in soluble tannins that shield the growing seed. Inside, the embryo quietly matures.",
    moisture: 82,
    sugars: 24,
    tannins: 88,
    skinHex: "#5D7A41",
    highlightHex: "#8CAA62",
    pulpHex: "#B5C292",
    wrinkleAmount: 0.02,
    bloomAmount: 0.08,
    scaleY: 0.86,
    scaleXZ: 0.82,
  },
  {
    id: "khalal",
    dayStart: 93,
    dayEnd: 138,
    name: "Khalal",
    arabic: "خَلَال",
    tagline: "Crisp sun-break of amber gold",
    description:
      "Color breaks dramatically into luminous gold or crimson. As tannins recede, sucrose surges—creating the pear-like crunch prized in fresh Barhi dates.",
    moisture: 56,
    sugars: 48,
    tannins: 38,
    skinHex: "#D79A26",
    highlightHex: "#F0C858",
    pulpHex: "#E6C97E",
    wrinkleAmount: 0.06,
    bloomAmount: 0.14,
    scaleY: 1.0,
    scaleXZ: 0.96,
  },
  {
    id: "rutab",
    dayStart: 139,
    dayEnd: 172,
    name: "Rutab",
    arabic: "رُطَب",
    tagline: "Melting sweetness, softening from the tip",
    description:
      "Warmth transforms starch and sucrose into honeyed invert sugars. The tip yields translucent amber—soft, fleeting, and favored in Sunnah to break fast.",
    moisture: 36,
    sugars: 68,
    tannins: 11,
    skinHex: "#9F511F",
    highlightHex: "#D8893A",
    pulpHex: "#C7752C",
    wrinkleAmount: 0.34,
    bloomAmount: 0.24,
    scaleY: 1.02,
    scaleXZ: 0.98,
  },
  {
    id: "tamr",
    dayStart: 173,
    dayEnd: 200,
    name: "Tamr",
    arabic: "تَمْر",
    tagline: "Sun-cured mahogany, ready to fall",
    description:
      "Moisture falls below 25% while natural sugars concentrate up to 80% of dry weight. Wrinkles seal the caramel heart, preserving every drop of summer.",
    moisture: 18,
    sugars: 80,
    tannins: 4,
    skinHex: "#4D2212",
    highlightHex: "#8B4221",
    pulpHex: "#A85620",
    wrinkleAmount: 0.85,
    bloomAmount: 0.56,
    scaleY: 0.96,
    scaleXZ: 0.92,
  },
];

export type DateSkinId = "medjool" | "ajwa" | "sukkari" | "barhi";

export interface CutawaySkinPreset {
  id: DateSkinId;
  name: string;
  arabic: string;
  origin: string;
  skinColor: string;
  skinHighlight: string;
  pulpOuter: string;
  pulpInner: string;
  attenuationColor: string;
  endocarpColor: string;
  seedColor: string;
  wrinkleDepth: number;
  sheenAmount: number;
  roughness: number;
  scale: [number, number, number];
  note: string;
}

export const CUTAWAY_SKINS: CutawaySkinPreset[] = [
  {
    id: "medjool",
    name: "Medjool",
    arabic: "مَجْهُول",
    origin: "Morocco origin · Jordan Valley",
    skinColor: "#4D2211",
    skinHighlight: "#86411E",
    pulpOuter: "#A5511E",
    pulpInner: "#D98A3A",
    attenuationColor: "#C86C24",
    endocarpColor: "#DFCCB0",
    seedColor: "#5C3720",
    wrinkleDepth: 0.92,
    sheenAmount: 0.45,
    roughness: 0.48,
    scale: [1.06, 1.12, 1.0],
    note: "Thick, syrupy mahogany flesh with generous longitudinal folds and a rich caramel glow.",
  },
  {
    id: "ajwa",
    name: "Ajwa",
    arabic: "عَجْوَة",
    origin: "Al-Madinah, Saudi Arabia",
    skinColor: "#2C1D17",
    skinHighlight: "#4E352A",
    pulpOuter: "#6C3B23",
    pulpInner: "#9B5C36",
    attenuationColor: "#8A4722",
    endocarpColor: "#D5C1A6",
    seedColor: "#4E301E",
    wrinkleDepth: 0.72,
    sheenAmount: 0.72,
    roughness: 0.66,
    scale: [0.96, 0.88, 0.94],
    note: "Fine matte-black exocarp streaked with faint golden creases and delicate cacao-prune pulp.",
  },
  {
    id: "sukkari",
    name: "Sukkari",
    arabic: "سُكَّرِي",
    origin: "Al-Qassim, Saudi Arabia",
    skinColor: "#8F541E",
    skinHighlight: "#CA8637",
    pulpOuter: "#C47D27",
    pulpInner: "#EAB95A",
    attenuationColor: "#D99232",
    endocarpColor: "#E7D6BA",
    seedColor: "#6B4326",
    wrinkleDepth: 0.6,
    sheenAmount: 0.55,
    roughness: 0.44,
    scale: [0.98, 0.92, 0.96],
    note: "Golden butterscotch translucency that melts cleanly off its pale parchment endocarp lining.",
  },
  {
    id: "barhi",
    name: "Barhi Khalal",
    arabic: "بَرْحِي",
    origin: "Basra & Arabian Gulf",
    skinColor: "#C89824",
    skinHighlight: "#F0CA58",
    pulpOuter: "#DFC36C",
    pulpInner: "#EFE0AC",
    attenuationColor: "#E2BA4A",
    endocarpColor: "#ECE0C8",
    seedColor: "#7A5231",
    wrinkleDepth: 0.14,
    sheenAmount: 0.28,
    roughness: 0.3,
    scale: [0.92, 0.9, 0.92],
    note: "Crisp, taut golden harvest before wrinkling—flesh snaps like honeyed pear around a young seed.",
  },
];

export interface AnatomyPart {
  id: string;
  label: string;
  arabic: string;
  role: string;
  detail: string;
  openMin: number;
}

export const ANATOMY_PARTS: AnatomyPart[] = [
  {
    id: "exocarp",
    label: "Exocarp",
    arabic: "القِشْرَة",
    role: "Protective skin & natural sugar bloom",
    detail:
      "The thin dermal outer coat shifts from emerald Kimri to wrinkled mahogany Tamr, often dusted with microscopic crystallized sugars that scatter soft desert light.",
    openMin: 0,
  },
  {
    id: "mesocarp",
    label: "Mesocarp",
    arabic: "اللُّبّ",
    role: "Honey-amber edible flesh",
    detail:
      "Thick parenchymatous pulp threaded with subtle fiber and tannin cells. Its ratio of moisture to invert sugars defines whether a date melts, snaps, or chews.",
    openMin: 0.2,
  },
  {
    id: "endocarp",
    label: "Endocarp",
    arabic: "الغِشَاء",
    role: "Paper-thin parchment lining",
    detail:
      "A delicate, tissue-light creamy membrane cradling the seed cavity between the succulent flesh and the woody pit.",
    openMin: 0.35,
  },
  {
    id: "seed",
    label: "Seed, Groove & Hilum",
    arabic: "النَّوَاة",
    role: "Oblong endosperm carrying future groves",
    detail:
      "Hard cellulose-rich stone scored by a prominent longitudinal ventral groove with the central hilum attachment scar—the quiet architecture of a new palm.",
    openMin: 0.4,
  },
];

export interface OasisRegion {
  id: string;
  name: string;
  arabic: string;
  subtitle: string;
  coordinates: string;
  soil: string;
  harvestWindow: string;
  annualYield: string;
  signatureVarieties: string[];
  story: string;
  surfaceTint: string;
  horizonTint: string;
  elevationNote: string;
}

export const OASIS_REGIONS: OasisRegion[] = [
  {
    id: "madinah",
    name: "Al-Madinah",
    arabic: "الْمَدِينَة",
    subtitle: "Blessed volcanic-soil groves",
    coordinates: "24.4672° N, 39.6112° E",
    soil: "Mineral-rich dark Harat volcanic earth over sweet groundwater",
    harvestWindow: "June (Rothana) – October (Peak Jul–Aug)",
    annualYield: "~343,000 tonnes · ~30,000 farms",
    signatureVarieties: ["Ajwa", "Safawi", "Mabroom", "Anbara"],
    story:
      "Home to the revered Ajwa of the Aliyah district. Dark basalt hills trap warmth while subterranean aquifers nourish groves tied directly to Prophetic tradition and daily hospitality.",
    surfaceTint: "#8A4D2F",
    horizonTint: "#CFA273",
    elevationNote: "608 m above sea level",
  },
  {
    id: "alula",
    name: "Al-Ula",
    arabic: "الْعُلَا",
    subtitle: "Ancient sandstone canyon oasis",
    coordinates: "26.6084° N, 37.9232° E",
    soil: "Alluvial valley silt flanked by towering iron-rich sandstone cliffs",
    harvestWindow: "Mid-August – October (Peak Sept)",
    annualYield: "~116,000–130,000 tonnes · 3–4M palms",
    signatureVarieties: ["Barni Al-Ula", "Medjool", "Anbara", "Sifri"],
    story:
      "Millions of palms shelter beneath dramatic red rock walls along ancient incense caravan routes. Gravity-fed channels sustain layered canopies where dates ripen in slow desert echoes.",
    surfaceTint: "#A95B34",
    horizonTint: "#DFBA8D",
    elevationNote: "692 m canyon floor",
  },
  {
    id: "qassim",
    name: "Al-Qassim",
    arabic: "الْقَصِيم",
    subtitle: "Heartland of desert sweetness",
    coordinates: "26.3592° N, 43.9818° E",
    soil: "Fine Najd desert sand warmed by fierce summer sun",
    harvestWindow: "Late June – October (Peak August)",
    annualYield: "~578,000+ tonnes · 10M+ palms",
    signatureVarieties: ["Sukkari", "Sagai", "Barhi", "Khudri"],
    story:
      "The undisputed capital of Arabian date volume. Intense dry days and cooling Najd nights concentrate golden butterscotch sugars inside every Sukkari crown.",
    surfaceTint: "#BA7B42",
    horizonTint: "#E5C69A",
    elevationNote: "620 m Najd plateau",
  },
  {
    id: "alahsa",
    name: "Al-Ahsa",
    arabic: "الْأَحْسَاء",
    subtitle: "UNESCO oasis of flowing springs",
    coordinates: "25.3800° N, 49.5888° E",
    soil: "Coastal-influenced loam fed by natural subterranean springs",
    harvestWindow: "Late May – Early October",
    annualYield: "~120,000–210,000 tonnes",
    signatureVarieties: ["Khalas", "Shishi", "Raziz", "Khunaizi"],
    story:
      "One of the oldest continuous palm oases on earth. Subtropical humidity near the Gulf gives Al-Ahsa Khalas dates their famously silky, buttery caramel body.",
    surfaceTint: "#6E5A36",
    horizonTint: "#D8C097",
    elevationNote: "154 m coastal oasis",
  },
];

export interface HeritageEntry {
  id: string;
  mode: "scripture" | "science";
  source: string;
  arabicTitle: string;
  title: string;
  quote: string;
  context: string;
  metrics?: { label: string; value: string }[];
}

export const HERITAGE_ENTRIES: HeritageEntry[] = [
  {
    id: "maryam",
    mode: "scripture",
    source: "Quran · Surah Maryam 19:23–26",
    arabicTitle: "سُورَةُ مَرْيَم",
    title: "Comfort beneath the palm",
    quote:
      "And shake toward you the trunk of the palm tree; it will drop upon you fresh, ripe dates (rutab). So eat and drink and be comforted.",
    context:
      "Mentioned over twenty times across the Quran, the date palm (Nakhl) stands as a living metaphor of mercy, resilience, shade, and provision in barren ground.",
    metrics: [
      { label: "Quran mentions", value: "20+ times" },
      { label: "Stage named", value: "Rutab (fresh)" },
    ],
  },
  {
    id: "maryam-science",
    mode: "science",
    source: "Obstetric & Nutritional Research",
    arabicTitle: "عِلْمٌ وَحِكْمَة",
    title: "Why fresh dates ease childbirth",
    quote:
      "Clinical studies associate late-pregnancy date consumption with natural oxytocin-like uterine support, smoother cervical dilation, and reduced postpartum bleeding.",
    context:
      "Rapid natural glucose fuels muscular stamina during labor while potassium, magnesium, and micronutrients protect recovery.",
    metrics: [
      { label: "Primary energy", value: "Glucose & fructose" },
      { label: "Key minerals", value: "K+ & Mg" },
    ],
  },
  {
    id: "iftar-sunnah",
    mode: "scripture",
    source: "Sunan Abu Dawud 2356 · Sahih Muslim 2046",
    arabicTitle: "سُنَّةُ الْإِفْطَار",
    title: "First bite at Maghrib",
    quote:
      "The Prophet (ﷺ) broke his fast with fresh dates (rutab) before prayer; if none were available, with dried dates (tamr); and if none, with sips of water.",
    context:
      "Prophetic wisdom also praised the presence of dates inside the home as sustenance and barakah: a house without dates knows quiet hunger.",
    metrics: [
      { label: "Sunnah sequence", value: "Rutab → Tamr → Water" },
      { label: "Morning ritual", value: "7 Ajwa (Bukhari 5445)" },
    ],
  },
  {
    id: "iftar-science",
    mode: "science",
    source: "Metabolic Fasting Physiology",
    arabicTitle: "تَجْدِيدُ الطَّاقَة",
    title: "Gentle restoration after long fasting",
    quote:
      "After 12 to 15 hours of fasting, blood sugar and electrolytes dip. Invert sugars enter smoothly while soluble fiber prevents sharp spikes and curbs overeating.",
    context:
      "Paired with cool water, two or three dates gently wake digestion during Maghrib prayer before the main evening table arrives.",
    metrics: [
      { label: "Potassium (Medjool)", value: "~696 mg / 100g" },
      { label: "Dietary fiber", value: "6.5–8 g / 100g" },
    ],
  },
];

export type CollectionCategory = "all" | "sacred" | "royal" | "soft" | "everyday";

export interface DateVariety {
  id: string;
  name: string;
  arabic: string;
  origin: string;
  regionTag: string;
  category: Exclude<CollectionCategory, "all">;
  flavorNotes: string[];
  texture: string;
  ripeness: "Khalal" | "Rutab" | "Tamr";
  giApprox: string;
  fiberG: string;
  potassiumMg: string;
  antioxidant: "Exceptional" | "High" | "Moderate-High" | "Balanced";
  sweetness: number; // 1-5
  chew: number; // 1-5 (1 melting, 5 firm chewy)
  samplePriceBdt: number; // ILLUSTRATIVE SAMPLE ONLY
  packWeight: string;
  skinHex: string;
  highlightHex: string;
  accentHex: string;
  pairing: string;
  story: string;
  badge?: string;
}

export const DATE_VARIETIES: DateVariety[] = [
  {
    id: "ajwa",
    name: "Ajwa Al-Aliyah",
    arabic: "عَجْوَة",
    origin: "Al-Madinah, KSA",
    regionTag: "Madinah",
    category: "sacred",
    flavorNotes: ["Prune", "Dark Cocoa", "Warm Earth"],
    texture: "Fine, soft & matte-velvet",
    ripeness: "Tamr",
    giApprox: "~55.9 (Low GL)",
    fiberG: "6.5–7.0 g",
    potassiumMg: "~652 mg",
    antioxidant: "Exceptional",
    sweetness: 3,
    chew: 2,
    samplePriceBdt: 1450,
    packWeight: "500 g",
    skinHex: "#2C1D17",
    highlightHex: "#553B2E",
    accentHex: "#B88B4A",
    pairing: "Lightly roasted cardamom Arabic qahwa",
    story:
      "Revered in Prophetic tradition and grown only in Madinah's volcanic soil. Mildly sweet with extraordinary flavonoid density—best trusted from verified origin lots.",
    badge: "Origin Verified*",
  },
  {
    id: "medjool",
    name: "Royal Medjool",
    arabic: "مَجْهُول",
    origin: "Jordan Valley / Palestine",
    regionTag: "Levant",
    category: "royal",
    flavorNotes: ["Toffee Caramel", "Wild Honey", "Maple"],
    texture: "Plump, succulent & chewy",
    ripeness: "Tamr",
    giApprox: "~55",
    fiberG: "6.7–8.0 g",
    potassiumMg: "~696 mg",
    antioxidant: "High",
    sweetness: 5,
    chew: 3,
    samplePriceBdt: 1650,
    packWeight: "500 g",
    skinHex: "#542412",
    highlightHex: "#8F4420",
    accentHex: "#C87B2D",
    pairing: "Toasted Marcona almonds & black tea",
    story:
      "Celebrated as the King of Dates for its generous jewel-like stature and lingering butter-caramel syrup—a centerpiece for Eid hospitality.",
    badge: "House Reserve*",
  },
  {
    id: "sukkari",
    name: "Golden Sukkari",
    arabic: "سُكَّرِي",
    origin: "Al-Qassim, KSA",
    regionTag: "Al-Qassim",
    category: "soft",
    flavorNotes: ["Butterscotch", "Honeycomb", "Cream"],
    texture: "Meltingly tender",
    ripeness: "Rutab",
    giApprox: "~54",
    fiberG: "6.0–7.0 g",
    potassiumMg: "~600+ mg",
    antioxidant: "High",
    sweetness: 5,
    chew: 1,
    samplePriceBdt: 1180,
    packWeight: "500 g",
    skinHex: "#9F6020",
    highlightHex: "#DCA048",
    accentHex: "#DC9B48",
    pairing: "Unsweetened saffron qahwa & pistachio",
    story:
      "Sun-kissed in Al-Qassim until its golden flesh practically dissolves on the tongue. A beloved crowd favorite on family Iftar tables across Bangladesh.",
  },
  {
    id: "safawi",
    name: "Safawi Kalmi",
    arabic: "صَفَاوِي",
    origin: "Al-Madinah, KSA",
    regionTag: "Madinah",
    category: "sacred",
    flavorNotes: ["Clean Fig", "Molasses", "Raisin"],
    texture: "Smooth, sleek & softly chewy",
    ripeness: "Tamr",
    giApprox: "~52",
    fiberG: "6.5 g",
    potassiumMg: "~600+ mg",
    antioxidant: "High",
    sweetness: 4,
    chew: 3,
    samplePriceBdt: 920,
    packWeight: "500 g",
    skinHex: "#2F1D18",
    highlightHex: "#5B3B30",
    accentHex: "#B56E42",
    pairing: "Chilled spring water & roasted walnuts",
    story:
      "Sharing Ajwa's dark Madinah lineage with a cleaner, rounder fruit sweetness and less fibrous bite—ideal for everyday Sunnah devotion.",
  },
  {
    id: "mabroom",
    name: "Mabroom",
    arabic: "مَبْرُوم",
    origin: "Al-Madinah, KSA",
    regionTag: "Madinah",
    category: "sacred",
    flavorNotes: ["Dry Caramel", "Hazelnut", "Bark"],
    texture: "Slender, taut & pleasantly chewy",
    ripeness: "Tamr",
    giApprox: "~50",
    fiberG: "6.5 g",
    potassiumMg: "~580+ mg",
    antioxidant: "Moderate-High",
    sweetness: 2,
    chew: 5,
    samplePriceBdt: 1120,
    packWeight: "500 g",
    skinHex: "#6D3A22",
    highlightHex: "#A4643E",
    accentHex: "#C79361",
    pairing: "Spiced ginger tea or dark espresso",
    story:
      "Long, architectural, and refined. For connoisseurs who prefer restrained sweetness and a smooth, lingering chewy finish.",
  },
  {
    id: "anbara",
    name: "Anbara Reserve",
    arabic: "عَنْبَرَة",
    origin: "Al-Madinah, KSA",
    regionTag: "Madinah",
    category: "royal",
    flavorNotes: ["Velvet Honey", "Dried Pear", "Cedar"],
    texture: "Meaty, plush & delicate",
    ripeness: "Tamr",
    giApprox: "~50–55",
    fiberG: "6.0 g",
    potassiumMg: "~575 mg",
    antioxidant: "High",
    sweetness: 3,
    chew: 2,
    samplePriceBdt: 1750,
    packWeight: "500 g",
    skinHex: "#6E2E19",
    highlightHex: "#A64E2E",
    accentHex: "#B88B4A",
    pairing: "Aged oolong or plain rosewater qahwa",
    story:
      "One of Madinah's rarest elongated harvests—large and velvety with calm, unhurried sweetness crafted for keepsake gifting.",
    badge: "Limited Lot*",
  },
  {
    id: "sagai",
    name: "Two-Tone Sagai",
    arabic: "صَقْعِي",
    origin: "Al-Qassim, KSA",
    regionTag: "Al-Qassim",
    category: "royal",
    flavorNotes: ["Light Butterscotch", "Toasted Almond"],
    texture: "Crisp golden tip, soft body",
    ripeness: "Tamr",
    giApprox: "~44.6 (Low)",
    fiberG: "4.5–5.0 g",
    potassiumMg: "~550 mg",
    antioxidant: "Moderate-High",
    sweetness: 3,
    chew: 4,
    samplePriceBdt: 1050,
    packWeight: "500 g",
    skinHex: "#915524",
    highlightHex: "#DCB05B",
    accentHex: "#E0BA68",
    pairing: "Tahini drizzle & roasted sesame",
    story:
      "Unmistakably crowned with a pale golden collar and deep bronze body—two textures in a single bite and naturally among the lowest-GI luxury dates.",
  },
  {
    id: "khalas",
    name: "Al-Ahsa Khalas",
    arabic: "خَلَاص",
    origin: "Al-Ahsa Oasis, KSA",
    regionTag: "Al-Ahsa",
    category: "soft",
    flavorNotes: ["Buttery Caramel", "Warm Brown Sugar"],
    texture: "Supple, sticky-soft amber",
    ripeness: "Tamr",
    giApprox: "~52–55",
    fiberG: "7.0 g",
    potassiumMg: "~600 mg",
    antioxidant: "High",
    sweetness: 4,
    chew: 2,
    samplePriceBdt: 890,
    packWeight: "500 g",
    skinHex: "#8C4D1E",
    highlightHex: "#C97E33",
    accentHex: "#C87B2D",
    pairing: "Cardamom Gulf gahwa",
    story:
      "The undisputed jewel of UNESCO-listed Al-Ahsa oasis, admired across the Gulf for silky caramel balance and polyphenol richness.",
  },
  {
    id: "mazafati",
    name: "Bam Mazafati",
    arabic: "مَضَافَتِي",
    origin: "Bam, Iran",
    regionTag: "Iran",
    category: "soft",
    flavorNotes: ["Dark Plum", "Soft Molasses", "Berry"],
    texture: "High-moisture, ultra-silky",
    ripeness: "Rutab",
    giApprox: "~50–55",
    fiberG: "6.0 g",
    potassiumMg: "~650 mg",
    antioxidant: "Moderate-High",
    sweetness: 4,
    chew: 1,
    samplePriceBdt: 680,
    packWeight: "600 g",
    skinHex: "#311E20",
    highlightHex: "#5C393B",
    accentHex: "#8E5746",
    pairing: "Chilled milk or plain Maghrib water",
    story:
      "A cherished Ramadan household staple in Bangladesh—lush, glossy, and chilled straight from cold-storage for instant Iftar comfort.",
  },
  {
    id: "zahidi",
    name: "Golden Zahidi",
    arabic: "زَاهِدِي",
    origin: "Mesopotamian Plains",
    regionTag: "Regional",
    category: "everyday",
    flavorNotes: ["Roasted Nut", "Light Honey", "Grain"],
    texture: "Semi-dry, firm & clean",
    ripeness: "Tamr",
    giApprox: "~45–50",
    fiberG: "8.0 g",
    potassiumMg: "~475 mg",
    antioxidant: "Balanced",
    sweetness: 2,
    chew: 4,
    samplePriceBdt: 520,
    packWeight: "1 kg",
    skinHex: "#A47E3E",
    highlightHex: "#CFB06A",
    accentHex: "#C79361",
    pairing: "Morning oats, baking & spiced chai",
    story:
      "Top dietary fiber per gram with understated sweetness—an honest, nourishing pantry date for year-round vitality.",
  },
];

export const GIFT_PRESETS = [
  {
    id: "tasting-flight",
    name: "The Four-Oasis Flight",
    subtitle: "4 contrasted textures in one embossed linen drawer",
    slots: 4,
    defaultIds: ["ajwa", "medjool", "sukkari", "sagai"],
    samplePriceBdt: 2850,
  },
  {
    id: "madinah-sanctuary",
    name: "Madinah Keepsake Chest",
    subtitle: "Two revered Al-Madinah harvests, brass-foiled seal",
    slots: 2,
    defaultIds: ["ajwa", "anbara"],
    samplePriceBdt: 2490,
  },
];
