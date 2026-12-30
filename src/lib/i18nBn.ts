import type { Locale } from "@/components/SiteHeader";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNumber(value: number, locale: Locale): string {
  const formatted = Number(value || 0).toLocaleString("en-US");
  return locale === "bn" ? toBnDigits(formatted) : formatted;
}

export function formatBdt(amount: number, locale: Locale, withStar = false): string {
  const num = formatNumber(amount, locale);
  return `৳${num}${withStar ? "*" : ""}`;
}

export function formatWeight(weight: string, locale: Locale): string {
  if (locale !== "bn") return weight;
  return toBnDigits(weight)
    .replace(/\bkg\b/gi, "কেজি")
    .replace(/\bg\b/gi, "গ্রাম");
}

export function formatRipeness(stage: string, locale: Locale): string {
  if (locale !== "bn") return stage;
  const map: Record<string, string> = {
    Hababouk: "হাবাবুক",
    Kimri: "কিমরি",
    Khalal: "খালাল",
    Rutab: "রুতাব",
    Tamr: "তামর",
  };
  return map[stage] ?? stage;
}

export function formatBadge(badge: string | undefined, locale: Locale): string | undefined {
  if (!badge || locale !== "bn") return badge;
  const map: Record<string, string> = {
    "Origin Verified*": "যাচাইকৃত উৎস*",
    "House Reserve*": "বিশেষ সংগ্রহ*",
    "Limited Lot*": "সীমিত লট*",
  };
  return map[badge] ?? badge;
}

export function formatAntioxidant(value: string, locale: Locale): string {
  if (locale !== "bn") return value;
  const map: Record<string, string> = {
    Exceptional: "অনন্য উচ্চমাত্রার",
    High: "উচ্চমাত্রার",
    "Moderate-High": "মাঝারি-উচ্চ",
    Balanced: "সুষম",
  };
  return map[value] ?? value;
}

export function localizeGi(gi: string, locale: Locale): string {
  if (locale !== "bn") return gi;
  return toBnDigits(gi)
    .replace("(Low GL)", "(কম গ্লাইসেমিক লোড)")
    .replace("(Low)", "(কম)");
}

export function localizeUnitG(val: string, locale: Locale): string {
  if (locale !== "bn") return val;
  return toBnDigits(val).replace(/\bmg\b/gi, "মি.গ্রা.").replace(/\bg\b/gi, "গ্রাম");
}

export function getSavedLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem("mc_locale");
    return raw === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}

export function saveLocale(locale: Locale) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("mc_locale", locale);
    document.documentElement.lang = locale;
  } catch {
    // ignore storage errors
  }
}

export const RIPENING_BN: Record<
  string,
  { name: string; tagline: string; description: string }
> = {
  hababouk: {
    name: "হাবাবুক",
    tagline: "বসন্তের পরাগায়নের পর প্রথম কুঁড়ি",
    description:
      "সোনালি ছড়ার গায়ে মুক্তোর মতো ছোট্ট সাদা-ক্রিম দানা ফুটে ওঠে। মরুভূমির প্রখর গরম আসার আগেই বসন্তের নরম বাতাসে ভেতরে ভেতরে বেড়ে ওঠে নতুন ফল।",
  },
  kimri: {
    name: "কিমরি",
    tagline: "সবুজ সজীবতা ও মরুভূমির শিকড়ের শক্তি",
    description:
      "টানটান সবুজ আপেলের মতো রঙে প্রায় ৮৫% আর্দ্রতা নিয়ে খেজুর বড় হয়। ভেতরের কষ (ট্যানিন) কচি আঁটিকে সুরক্ষিত রাখে, আর নীরবে তৈরি হয় পূর্ণতা।",
  },
  khalal: {
    name: "খালাল",
    tagline: "রোদে ঝলমলে সোনালি-আম্বর রং",
    description:
      "কষ কমতে শুরু করে আর প্রাকৃতিক চিনি বেড়ে গিয়ে ফল উজ্জ্বল সোনালি বা লালচে হয়ে ওঠে। এই ধাপে তাজা বারহি খেজুর নাশপাতির মতো মচমচে ও মিষ্টি লাগে।",
  },
  rutab: {
    name: "রুতাব",
    tagline: "আগা থেকে নরম হওয়া মধুর মিষ্টতা",
    description:
      "গরমের পরশে স্টার্চ ও চিনি বদলে গিয়ে মধুর মতো নরম প্রাকৃতিক রসে পরিণত হয়। খেজুরের আগাটা কাঁচের মতো স্বচ্ছ ও তুলতুলে হয়—ইফতারে সুন্নাহসম্মত সবচেয়ে প্রিয় ধাপ।",
  },
  tamr: {
    name: "তামর",
    tagline: "রোদে পাকা গাঢ় ক্যারামেল—ঝরে পড়ার মুহূর্ত",
    description:
      "আর্দ্রতা ২৫%-এর নিচে নেমে আসে, আর প্রাকৃতিক মিষ্টতা ঘন হয়ে ৮০% পর্যন্ত পৌঁছায়। সূক্ষ্ম ভাঁজের ভেতর জমে থাকে গ্রীষ্মের পুরো রোদ ও ক্যারামেলের ঘ্রাণ।",
  },
};

export const CUTAWAY_SKINS_BN: Record<
  string,
  { name: string; origin: string; note: string }
> = {
  medjool: {
    name: "মেদজুল",
    origin: "মরক্কো জাত · জর্ডান ভ্যালি",
    note: "পুরু ও রসালো গাঢ় বাদামি শাঁস, লম্বাটে ভাঁজ আর মুখে লেগে থাকা মধুর ক্যারামেল স্বাদ।",
  },
  ajwa: {
    name: "আজওয়া",
    origin: "মদিনা মুনাওয়ারা, সৌদি আরব",
    note: "মসৃণ ও কোমল কালচে-ভেলভেট খোসা, সূক্ষ্ম সোনালি রেখা আর হালকা কোকো-আলুবোখারার মতো সুবাসিত শাঁস।",
  },
  sukkari: {
    name: "সুক্কারি",
    origin: "আল-কাসিম, সৌদি আরব",
    note: "সোনালি বাটারস্কচের মতো স্বচ্ছ মিষ্টতা, যা ভেতরের পাতলা পর্দা থেকে মুখে নিতেই গলে যায়।",
  },
  barhi: {
    name: "বারহি খালাল",
    origin: "বসরা ও আরব উপসাগরীয় অঞ্চল",
    note: "ভাঁজ পড়ার আগের টানটান সোনালি খেজুর—কামড়ে মধুর নাশপাতির মতো মচমচে ও সতেজ লাগে।",
  },
};

export const ANATOMY_PARTS_BN: Record<
  string,
  { label: string; role: string; detail: string }
> = {
  exocarp: {
    label: "খোসা (এক্সোকার্প)",
    role: "সুরক্ষাময় আবরণ ও প্রাকৃতিক সুগার ব্লুম",
    detail:
      "সবুজ কিমরি থেকে ভাঁজপড়া গাঢ় তামর পর্যন্ত খেজুরের এই পাতলা বাইরের আবরণে অনেক সময় সূক্ষ্ম প্রাকৃতিক মিষ্টির আস্তরণ জমে, যা আলোয় নরম আভা ছড়ায়।",
  },
  mesocarp: {
    label: "শাঁস (মেসোকার্প)",
    role: "মধু-আম্বর রঙের রসালো অংশ",
    detail:
      "সূক্ষ্ম আঁশে গাঁথা পুরু এই অংশই খেজুরের আসল স্বাদ। আর্দ্রতা ও প্রাকৃতিক মিষ্টির ভারসাম্যই ঠিক করে খেজুরটি মুখে গলে যাবে, মচমচে হবে, নাকি চিবিয়ে খেতে ভালো লাগবে।",
  },
  endocarp: {
    label: "পাতলা পর্দা (এন্ডোকার্প)",
    role: "আঁটি ঘিরে থাকা কাগজের মতো আস্তরণ",
    detail:
      "রসালো শাঁস আর শক্ত আঁটির মাঝখানে থাকা অতি সূক্ষ্ম ক্রিম-রঙা ঝিল্লি, যা আঁটিকে আলতো করে জড়িয়ে রাখে।",
  },
  seed: {
    label: "আঁটি, খাঁজ ও হাইলাম",
    role: "নতুন খেজুর গাছের জীবনধারণকারী বীজ",
    detail:
      "লম্বাটে শক্ত আঁটির বুক চিরে বয়ে যাওয়া স্পষ্ট খাঁজ আর মাঝখানের হাইলাম—আল্লাহর সৃষ্টির এক অপূর্ব নকশা, যার ভেতরে লুকিয়ে থাকে আগামীর খেজুর বাগান।",
  },
};

export const OASIS_REGIONS_BN: Record<
  string,
  {
    name: string;
    subtitle: string;
    soil: string;
    harvestWindow: string;
    annualYield: string;
    elevationNote: string;
    story: string;
    varieties: Record<string, string>;
  }
> = {
  madinah: {
    name: "মদিনা মুনাওয়ারা",
    subtitle: "বরকতময় আগ্নেয় মাটির খেজুর বাগান",
    soil: "মিষ্টি ভূগর্ভস্থ পানির ওপর খনিজসমৃদ্ধ কালো হাররাত আগ্নেয় মাটি",
    harvestWindow: "জুন (রুথানা) – অক্টোবর (মূল মৌসুম জুলাই–আগস্ট)",
    annualYield: "প্রায় ৩,৪৩,০০০ টন · ~৩০,০০০ বাগান",
    elevationNote: "সমুদ্রপৃষ্ঠ থেকে ৬০৮ মিটার ওপরে",
    story:
      "আলিয়া এলাকার প্রখ্যাত আজওয়া খেজুরের আদি ঠিকানা। কালো ব্যাসাল্ট পাহাড়ের উষ্ণতা আর মাটির নিচের নির্মল পানির ছোঁয়ায় বেড়ে ওঠে নবী করীম (ﷺ)-এর স্মৃতিবিজড়িত এই বাগানগুলো।",
    varieties: { Ajwa: "আজওয়া", Safawi: "সাফাওয়ি", Mabroom: "মাবরুম", Anbara: "আনবারা" },
  },
  alula: {
    name: "আল-উলা",
    subtitle: "প্রাচীন বেলেপাথর গিরিখাতের মরূদ্যান",
    soil: "আয়রনসমৃদ্ধ লালচে বেলেপাথর পাহাড়ঘেরা পলিমাটির উপত্যকা",
    harvestWindow: "মধ্য-আগস্ট – অক্টোবর (মূল মৌসুম সেপ্টেম্বর)",
    annualYield: "প্রায় ১,১৬,০০০–১,৩০,০০০ টন · ৩০–৪০ লক্ষ গাছ",
    elevationNote: "৬৯২ মিটার গিরিখাত সমতল",
    story:
      "প্রাচীন কাফেলা পথের ধারে সুউচ্চ লাল পাহাড়ের ছায়ায় দাঁড়িয়ে আছে লক্ষ লক্ষ খেজুর গাছ। প্রাকৃতিক ঢালে বয়ে যাওয়া ঝর্ণার পানিতে ধীরে ধীরে পেকে ওঠে অনন্য স্বাদের খেজুর।",
    varieties: { "Barni Al-Ula": "বারনি আল-উলা", Medjool: "মেদজুল", Anbara: "আনবারা", Sifri: "সিফরি" },
  },
  qassim: {
    name: "আল-কাসিম",
    subtitle: "মরু-মিষ্টতার হৃদয়কেন্দ্র",
    soil: "তীব্র গ্রীষ্মের রোদে উষ্ণ নাজদ অঞ্চলের মিহি বালুময় মাটি",
    harvestWindow: "জুনের শেষ – অক্টোবর (মূল মৌসুম আগস্ট)",
    annualYield: "প্রায় ৫,৭৮,০০০+ টন · ১ কোটিরও বেশি গাছ",
    elevationNote: "৬২০ মিটার নাজদ মালভূমি",
    story:
      "আরবের সবচেয়ে বড় খেজুর উৎপাদন কেন্দ্র। দিনের প্রখর শুষ্ক রোদ আর রাতের শীতল হাওয়া প্রতিটি সোনালি সুক্কারি খেজুরের ভেতর জমিয়ে তোলে ঘন বাটারস্কচের মতো মিষ্টি রস।",
    varieties: { Sukkari: "সুক্কারি", Sagai: "সাগাই", Barhi: "বারহি", Khudri: "খুদরি" },
  },
  alahsa: {
    name: "আল-আহসা",
    subtitle: "প্রবহমান ঝর্ণার ইউনেস্কো-স্বীকৃত মরূদ্যান",
    soil: "প্রাকৃতিক ভূগর্ভস্থ ঝর্ণায় সিঞ্চিত উপকূলঘেঁষা দোআঁশ মাটি",
    harvestWindow: "মের শেষ – অক্টোবরের শুরু",
    annualYield: "প্রায় ১,২০,০০০–২,১০,০০০ টন",
    elevationNote: "১৫৪ মিটার উপকূলীয় মরূদ্যান",
    story:
      "পৃথিবীর প্রাচীনতম নিরবচ্ছিন্ন খেজুর মরূদ্যানগুলোর একটি। উপসাগরীয় হালকা আর্দ্রতায় আল-আহসার খালাস খেজুর পায় তার বিখ্যাত মাখনের মতো মোলায়েম ও ক্যারামেলঘন স্বাদ।",
    varieties: { Khalas: "খালাস", Shishi: "শিশি", Raziz: "রাজিজ", Khunaizi: "খুনাইজি" },
  },
};

export const HERITAGE_BN: Record<
  string,
  {
    source: string;
    title: string;
    quote: string;
    context: string;
    metrics: { label: string; value: string }[];
  }
> = {
  maryam: {
    source: "আল-কুরআন · সূরা মারইয়াম ১৯:২৩–২৬",
    title: "খেজুর গাছের ছায়ায় সান্ত্বনা",
    quote:
      "“আর তুমি খেজুর গাছের কাণ্ড ধরে নিজের দিকে নাড়া দাও, তা তোমার ওপর তাজা পাকা খেজুর (রুতাব) ঝরিয়ে দেবে। অতঃপর খাও, পান করো এবং চোখ জুড়াও।”",
    context:
      "পবিত্র কুরআনে বিশবারেরও বেশি উল্লেখিত খেজুর গাছ (নাখল) রহমত, সহনশীলতা, ছায়া এবং মরু-প্রান্তরে রিযিকের এক জীবন্ত নিদর্শন।",
    metrics: [
      { label: "কুরআনে উল্লেখ", value: "২০+ বার" },
      { label: "উল্লেখিত ধাপ", value: "রুতাব (তাজা পাকা)" },
    ],
  },
  "maryam-science": {
    source: "প্রসূতি ও পুষ্টিবিজ্ঞান গবেষণা",
    title: "প্রসবকালীন সময়ে তাজা খেজুরের উপকারিতা",
    quote:
      "ক্লিনিক্যাল গবেষণায় দেখা গেছে, গর্ভাবস্থার শেষ দিকে নিয়মিত খেজুর গ্রহণ জরায়ুর স্বাভাবিক সংকোচন, সহজ প্রসব ও পরবর্তী রক্তক্ষরণ কমাতে সহায়ক ভূমিকা রাখে।",
    context:
      "তাৎক্ষণিক প্রাকৃতিক গ্লুকোজ শরীরের শক্তি জোগায়, আর পটাশিয়াম, ম্যাগনেশিয়াম ও খনিজ উপাদান মা ও শিশুর সুস্থতা রক্ষা করে।",
    metrics: [
      { label: "প্রধান শক্তির উৎস", value: "গ্লুকোজ ও ফ্রুক্টোজ" },
      { label: "প্রধান খনিজ", value: "পটাশিয়াম ও ম্যাগনেশিয়াম" },
    ],
  },
  "iftar-sunnah": {
    source: "সুনানে আবু দাউদ ২৩৫৬ · সহীহ মুসলিম ২০৪৬",
    title: "মাগরিবে ইফতারের প্রথম লোকমা",
    quote:
      "রাসূলুল্লাহ (ﷺ) নামাজের আগে কয়েকটি তাজা খেজুর (রুতাব) দিয়ে ইফতার করতেন; তাজা খেজুর না থাকলে শুকনা খেজুর (তামর) দিয়ে, আর তাও না থাকলে কয়েক ঢোক পানি পান করে ইফতার করতেন।",
    context:
      "হাদিসে ঘরের ভেতর খেজুর থাকাকে বরকত ও রিযিকের নিদর্শন হিসেবে বর্ণনা করা হয়েছে—যে ঘরে খেজুর থাকে, সে ঘরে অনাহারের ভয় কমে।",
    metrics: [
      { label: "সুন্নাহ ক্রম", value: "রুতাব → তামর → পানি" },
      { label: "সকালের আমল", value: "৭টি আজওয়া (বুখারী ৫৪৪৫)" },
    ],
  },
  "iftar-science": {
    source: "রোজার শারীরবৃত্তীয় বিশ্লেষণ",
    title: "দীর্ঘ রোজার পর কোমলভাবে শক্তি ফেরানো",
    quote:
      "১২ থেকে ১৫ ঘণ্টা রোজার পর রক্তের শর্করা ও ইলেকট্রোলাইট কমে যায়। খেজুরের প্রাকৃতিক চিনি ধীরে শক্তি জোগায় এবং এর ফাইবার হঠাৎ সুগার স্পাইক ও অতিরিক্ত খাবার খাওয়া নিয়ন্ত্রণ করে।",
    context:
      "ঠান্ডা পানির সাথে দুই-তিনটি খেজুর মাগরিবের নামাজের আগেই হজমপ্রক্রিয়াকে নরমভাবে জাগিয়ে তোলে।",
    metrics: [
      { label: "পটাশিয়াম (মেদজুল)", value: "~৬৯৬ মি.গ্রা. / ১০০ গ্রাম" },
      { label: "ডায়েটারি ফাইবার", value: "৬.৫–৮ গ্রাম / ১০০ গ্রাম" },
    ],
  },
};

export const PRODUCTS_BN: Record<
  string,
  {
    name: string;
    origin: string;
    flavorNotes: string[];
    texture: string;
    pairing: string;
    story: string;
  }
> = {
  ajwa: {
    name: "আজওয়া আল-আলিয়া",
    origin: "মদিনা মুনাওয়ারা, সৌদি আরব",
    flavorNotes: ["আলুবোখারা", "ডার্ক কোকো", "মাটির স্নিগ্ধ সুবাস"],
    texture: "সূক্ষ্ম, নরম ও মখমলের মতো মসৃণ",
    pairing: "হালকা ভাজা এলাচ আরবি কাহওয়া",
    story:
      "হাদিসে বিশেষ মর্যাদার সাথে বর্ণিত এই খেজুর কেবল মদিনার আগ্নেয় মাটিতেই জন্মায়। পরিমিত মিষ্টতা ও উচ্চমাত্রার অ্যান্টিঅক্সিডেন্টে ভরপুর—যাচাইকৃত উৎস থেকেই নেওয়া সবচেয়ে উত্তম।",
  },
  medjool: {
    name: "রয়্যাল মেদজুল",
    origin: "জর্ডান ভ্যালি / ফিলিস্তিন",
    flavorNotes: ["টফি ক্যারামেল", "বুনো মধু", "ম্যাপল"],
    texture: "বড়, রসালো ও চিবিয়ে খাওয়ার মতো",
    pairing: "ভাজা কাঠবাদাম ও কড়া রঙ চা",
    story:
      "‘খেজুরের রাজা’ নামে পরিচিত—রত্নের মতো বড় গড়ন আর দীর্ঘস্থায়ী মাখন-ক্যারামেলের রসে ঈদ ও অতিথি আপ্যায়নের জন্য অতুলনীয়।",
  },
  sukkari: {
    name: "গোল্ডেন সুক্কারি",
    origin: "আল-কাসিম, সৌদি আরব",
    flavorNotes: ["বাটারস্কচ", "মধুচক্র", "ক্রিম"],
    texture: "মুখে নিতেই গলে যাওয়ার মতো নরম",
    pairing: "চিনিবিহীন জাফরান কাহওয়া ও পেস্তা",
    story:
      "আল-কাসিমের রোদে পাকতে পাকতে এর সোনালি শাঁস জিভে ছোঁয়াতেই গলে যায়। বাংলাদেশের ইফতার টেবিলে সবার অন্যতম প্রিয় খেজুর।",
  },
  safawi: {
    name: "সাফাওয়ি কালমি",
    origin: "মদিনা মুনাওয়ারা, সৌদি আরব",
    flavorNotes: ["তাজা ডুমুর", "খেজুরের গুড়", "কিশমিশ"],
    texture: "মসৃণ, চকচকে ও নরম-চিবোনো",
    pairing: "শীতল পানি ও ভাজা আখরোট",
    story:
      "মদিনার কালচে আজওয়া গোত্রের হলেও এর মিষ্টতা আরও পরিচ্ছন্ন ও গোলাকার—প্রতিদিনের সুন্নাহ পালনের জন্য দারুণ মানানসই।",
  },
  mabroom: {
    name: "মাবরুম",
    origin: "মদিনা মুনাওয়ারা, সৌদি আরব",
    flavorNotes: ["ড্রাই ক্যারামেল", "হ্যাজেলনাট", "দারুচিনি ছাল"],
    texture: "লম্বাটে, টানটান ও পরিমিত চিবোনো",
    pairing: "আদা-মশলা চা বা ডার্ক কফি",
    story:
      "দীর্ঘ, মার্জিত গড়নের এই খেজুর তাদের জন্য যাঁরা কম মিষ্টি ও দীর্ঘস্থায়ী, সংযত স্বাদ পছন্দ করেন।",
  },
  anbara: {
    name: "আনবারা রিজার্ভ",
    origin: "মদিনা মুনাওয়ারা, সৌদি আরব",
    flavorNotes: ["মখমলি মধু", "শুকনা নাশপাতি", "সিডার কাঠ"],
    texture: "মাংসল, নরম ও রাজকীয়",
    pairing: "হালকা উলং বা গোলাপজল কাহওয়া",
    story:
      "মদিনার অন্যতম বিরল ও বড় আকারের খেজুর—শান্ত, গভীর মিষ্টতার কারণে বিশেষ উপহারের জন্য দারুণ সমাদৃত।",
  },
  sagai: {
    name: "টু-টোন সাগাই",
    origin: "আল-কাসিম, সৌদি আরব",
    flavorNotes: ["হালকা বাটারস্কচ", "ভাজা বাদাম"],
    texture: "আগায় মচমচে সোনালি, নিচে নরম",
    pairing: "তাহিনি ও ভাজা তিল",
    story:
      "একই খেজুরে দুটি রং ও দুটি টেক্সচার—হালকা সোনালি আগা আর গাঢ় ব্রোঞ্জ দেহ। প্রাকৃতিকভাবে কম গ্লাইসেমিক ইনডেক্সের অন্যতম অভিজাত জাত।",
  },
  khalas: {
    name: "আল-আহসা খালাস",
    origin: "আল-আহসা মরূদ্যান, সৌদি আরব",
    flavorNotes: ["বাটারি ক্যারামেল", "ব্রাউন সুগার"],
    texture: "নরম, রসে ভরা আম্বর শাঁস",
    pairing: "এলাচ আরবীয় গাহওয়া",
    story:
      "ইউনেস্কো-স্বীকৃত আল-আহসা মরূদ্যানের গর্ব—পুরো উপসাগরীয় অঞ্চলে এর মাখনের মতো মসৃণ ক্যারামেল স্বাদ দারুণ প্রশংসিত।",
  },
  mazafati: {
    name: "বাম মাজাফতি",
    origin: "বাম, ইরান",
    flavorNotes: ["কালো আলুবোখারা", "নরম গুড়", "বেরি"],
    texture: "বেশি আর্দ্র, রেশমি ও রসালো",
    pairing: "ঠান্ডা দুধ বা মাগরিবের শীতল পানি",
    story:
      "রমজানে বাংলাদেশের ঘরে ঘরে অতি প্রিয়—কোমল, উজ্জ্বল কালচে এই খেজুর ঠান্ডা অবস্থায় ইফতারে তাৎক্ষণিক তৃপ্তি আনে।",
  },
  zahidi: {
    name: "গোল্ডেন জাহিদি",
    origin: "মেসোপটেমিয়া সমতলভূমি",
    flavorNotes: ["ভাজা বাদাম", "হালকা মধু", "শস্যদানা"],
    texture: "আধা-শুকনা, দৃঢ় ও ঝরঝরে",
    pairing: "সকালের ওটস, বেকিং ও মশলা চা",
    story:
      "প্রতি গ্রামে সর্বোচ্চ ফাইবার আর পরিমিত মিষ্টতা—সারা বছরের সুস্থতার জন্য একদম খাঁটি ও নির্ভরযোগ্য খেজুর।",
  },
};

export const GIFTS_BN: Record<string, { name: string; subtitle: string }> = {
  "tasting-flight": {
    name: "চার মরূদ্যানের সম্ভার",
    subtitle: "নকশাকাটা লিনেন বক্সে ভিন্ন স্বাদের ৪টি বাছাইকৃত খেজুর",
  },
  "madinah-sanctuary": {
    name: "মদিনার মর্যাদাপূর্ণ উপহার বক্স",
    subtitle: "পিতলের ফয়েল সিলসহ মদিনার ২টি বিশেষ সংগ্রহ",
  },
};

export const CHAPTER_LABELS_BN: Record<string, string> = {
  canopy: "ভোরের খেজুর গাছ",
  ripening: "২০০ দিনের রোদ",
  anatomy: "৩ডি খেজুর",
  oasis: "মরূদ্যান",
  heritage: "কুরআন ও ঐতিহ্য",
  iftar: "ইফতার",
  collection: "সংগ্রহ",
  finder: "পছন্দের খেজুর",
  gifting: "উপহারের বক্স",
};

export const CATEGORIES_BN: Record<string, string> = {
  all: "সব সংগ্রহ",
  sacred: "মদিনার জাত",
  royal: "রাজকীয় টেবিল",
  soft: "নরম ও রসালো",
  everyday: "প্রতিদিনের জন্য",
};

export function getProductText(
  product: {
    id: string;
    name: string;
    nameBn?: string | null;
    origin: string;
    flavorNotes: string[];
    texture: string;
    pairing: string;
    story: string;
    storyBn?: string | null;
  },
  locale: Locale
) {
  if (locale !== "bn") {
    return {
      name: product.name,
      origin: product.origin,
      flavorNotes: product.flavorNotes,
      texture: product.texture,
      pairing: product.pairing,
      story: product.story,
    };
  }
  const bn = PRODUCTS_BN[product.id];
  return {
    name: product.nameBn?.trim() || bn?.name || product.name,
    origin: bn?.origin || product.origin,
    flavorNotes: bn?.flavorNotes || product.flavorNotes,
    texture: bn?.texture || product.texture,
    pairing: bn?.pairing || product.pairing,
    story: product.storyBn?.trim() || bn?.story || product.story,
  };
}

export function getGiftText(
  gift: { id: string; name: string; nameBn?: string | null; subtitle: string },
  locale: Locale
) {
  if (locale !== "bn") return { name: gift.name, subtitle: gift.subtitle };
  const bn = GIFTS_BN[gift.id];
  return {
    name: gift.nameBn?.trim() || bn?.name || gift.name,
    subtitle: bn?.subtitle || gift.subtitle,
  };
}
