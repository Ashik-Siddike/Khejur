"use client";

import { useState, useMemo } from "react";
import { Plus, X, MapPin, Sparkles } from "lucide-react";
import {
  type CollectionCategory,
} from "@/lib/datesData";
import type { ProductRecord } from "@/lib/types";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import {
  CATEGORIES_BN,
  formatAntioxidant,
  formatBadge,
  formatBdt,
  formatRipeness,
  formatWeight,
  getProductText,
  localizeGi,
  localizeUnitG,
  toBnDigits,
} from "@/lib/i18nBn";

interface CollectionChapterProps {
  atmosphere: Atmosphere;
  locale: Locale;
  products: ProductRecord[];
  stockUrgencyText?: string;
  onAddToBox: (variety: ProductRecord) => void;
}

const CATEGORIES: { id: CollectionCategory; label: string }[] = [
  { id: "all", label: "All Harvests" },
  { id: "sacred", label: "Madinah Origins" },
  { id: "royal", label: "Royal Table" },
  { id: "soft", label: "Soft & Melting" },
  { id: "everyday", label: "Everyday" },
];

export function CollectionChapter({
  atmosphere,
  locale,
  products,
  stockUrgencyText,
  onAddToBox,
}: CollectionChapterProps) {
  const isDark = atmosphere === "maghrib";
  const [category, setCategory] = useState<CollectionCategory>("all");
  const [inspecting, setInspecting] = useState<ProductRecord | null>(null);

  const filtered = useMemo(() => {
    if (category === "all") return products;
    return products.filter((v) => v.category === category);
  }, [category, products]);

  return (
    <section
      id="collection"
      className={`relative py-24 sm:py-32 surface-grain transition-colors duration-700 ${
        isDark ? "surface-grain-dark bg-[#2F2018] text-[#EFE3CE]" : "bg-[#EAE0CE] text-[#2D1C14]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 space-y-12">
        {/* Heading + category filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  locale === "bn"
                    ? "font-bn font-bold text-[clamp(2.1rem,4.2vw,3.6rem)] leading-[1.18]"
                    : "font-display text-[clamp(2.4rem,4.6vw,4.1rem)] leading-[1.06]"
                }
              >
                {locale === "en" ? "The Curated Collection" : "বাছাইকৃত খেজুর সংগ্রহ"}
              </h2>
              <span className={`font-arabic text-2xl sm:text-3xl ${isDark ? "text-[#DC9B48]" : "text-[#7C4227]"}`}>
                اَلْمَجْمُوعَة
              </span>
            </div>
            <p
              className={`text-lg max-w-[58ch] ${
                locale === "bn" ? "font-bn" : ""
              } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#583F2F]"}`}
            >
              {locale === "en"
                ? "Single-origin harvests arranged by flavor, moisture, and ritual. Select any specimen to study its tasting profile or place it in your Iftar box."
                : "স্বাদ, আর্দ্রতা ও ঐতিহ্য অনুযায়ী সাজানো প্রতিটি জাত। বিস্তারিত জানতে যেকোনো খেজুরে ক্লিক করুন বা আপনার ইফতার বক্সে যুক্ত করুন।"}
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter date varieties"
          >
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    ambientAudio.playTap(380);
                    setCategory(c.id);
                  }}
                  className={`px-4 py-2 rounded-full font-ui text-xs font-semibold border transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    active
                      ? isDark
                        ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                        : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                      : isDark
                      ? "border-[#B88B4A]/35 text-[#CDB99C] hover:border-[#DC9B48]"
                      : "border-[#8B6441]/35 text-[#583F2F] hover:border-[#2D1C14]"
                  }`}
                >
                  {locale === "bn" ? CATEGORIES_BN[c.id] ?? c.label : c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Open Museum Plinth Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filtered.map((item) => {
            const tx = getProductText(item, locale);
            const badgeText = formatBadge(item.badge, locale);
            return (
            <article
              key={item.id}
              className="group flex flex-col justify-between gap-5 pt-6 border-t brass-rule"
            >
              {/* Tactile specimen portrait plate (swaps to /images/varieties/{id}.webp seamlessly later) */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(440);
                    setInspecting(item);
                  }}
                  className={`w-full aspect-[5/4] rounded-2xl border overflow-hidden relative flex items-center justify-center transition-transform duration-500 group-hover:-translate-y-1 ${
                    isDark
                      ? "bg-[#251811] border-[#B88B4A]/28"
                      : "bg-[#DFCEB4] border-[#8B6441]/22"
                  }`}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 220 170"
                      className="w-40 h-32 transition-transform duration-500 group-hover:scale-105"
                      aria-hidden="true"
                    >
                    <defs>
                      <radialGradient id={`var-${item.id}`} cx="35%" cy="30%" r="72%">
                        <stop offset="0%" stopColor={item.highlightHex} />
                        <stop offset="60%" stopColor={item.skinHex} />
                        <stop offset="100%" stopColor="#1F120C" />
                      </radialGradient>
                    </defs>
                    {/* Soft travertine shadow */}
                    <ellipse cx="112" cy="136" rx="68" ry="12" fill="#24150D" opacity="0.22" />
                    {/* Back companion date */}
                    <ellipse
                      cx="140"
                      cy="90"
                      rx="32"
                      ry="44"
                      transform="rotate(24 140 90)"
                      fill={item.skinHex}
                      opacity="0.88"
                    />
                    {/* Foreground hero date specimen */}
                    <ellipse
                      cx="98"
                      cy="88"
                      rx="38"
                      ry="52"
                      transform="rotate(-12 98 88)"
                      fill={`url(#var-${item.id})`}
                    />
                    {/* Gloss highlight */}
                    <ellipse
                      cx="82"
                      cy="66"
                      rx="7"
                      ry="18"
                      transform="rotate(-24 82 66)"
                      fill="#F0E3CC"
                      opacity="0.28"
                    />
                    {/* Subtle organic crease */}
                    <path
                      d="M104 46 C94 74 106 106 96 130"
                      stroke="#241008"
                      strokeWidth="1.4"
                      fill="none"
                      opacity="0.32"
                    />
                    </svg>
                  )}

                  {/* Top-right Ripeness tag */}
                  <span
                    className={`absolute top-3.5 right-3.5 font-ui text-xs font-semibold px-2.5 py-1 rounded-full ${
                      locale === "bn" ? "font-bn" : ""
                    } ${
                      isDark
                        ? "bg-[#291B14]/82 text-[#DC9B48]"
                        : "bg-[#EDE3D0]/90 text-[#583F2F]"
                    }`}
                  >
                    {formatRipeness(item.ripeness, locale)}
                  </span>

                  {badgeText && (
                    <span
                      className={`absolute top-3.5 left-3.5 inline-flex items-center gap-1 font-ui text-xs font-semibold px-2.5 py-1 rounded-full bg-[#3C4A33] text-[#EFE3CE] ${
                        locale === "bn" ? "font-bn" : ""
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {badgeText}
                    </span>
                  )}
                </button>

                {/* Info */}
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className={`font-semibold text-2xl sm:text-[1.6rem] ${locale === "bn" ? "font-bn" : "font-serif"}`}>
                      <button
                        type="button"
                        onClick={() => setInspecting(item)}
                        className="hover:underline text-left"
                      >
                        {tx.name}
                      </button>
                    </h3>
                    <span className="font-arabic text-xl text-[#B88B4A] shrink-0">
                      {item.arabic}
                    </span>
                  </div>

                  <div className={`flex items-center gap-1.5 font-ui text-xs font-medium ${locale === "bn" ? "font-bn" : ""} ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                    <MapPin className="w-3.5 h-3.5 text-[#C87B2D] shrink-0" />
                    {tx.origin}
                  </div>

                  <p
                    className={`text-base leading-relaxed ${
                      locale === "bn" ? "font-bn" : ""
                    } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#4D3627]"}`}
                  >
                    {tx.flavorNotes.join(" · ")} — {tx.texture}
                  </p>
                </div>
              </div>

              {/* Footer price & action */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <div className={`font-ui tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
                  <div className="text-lg font-semibold">
                    {formatBdt(item.samplePriceBdt, locale, true)}
                  </div>
                  <div className={`text-xs ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                    {formatWeight(item.packWeight, locale)} · GI{" "}
                    {locale === "bn"
                      ? toBnDigits(item.giApprox.split(" ")[0])
                      : item.giApprox.split(" ")[0]}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(520);
                    onAddToBox(item);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-ui text-xs font-semibold transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    isDark
                      ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                      : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {locale === "bn" ? "বক্সে রাখুন" : "Add to Box"}
                </button>
              </div>
            </article>
            );
          })}
        </div>

        <p
          className={`font-ui text-xs pt-4 border-t brass-rule ${
            locale === "bn" ? "font-bn" : ""
          } ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}
        >
          {locale === "bn"
            ? "প্রতিটি অর্ডার নিরাপদে সংরক্ষণ করা হয় এবং আমাদের টিম সরাসরি WhatsApp-এ নিশ্চিত করে।"
            : stockUrgencyText
            ? `${stockUrgencyText} · Every order is safely recorded and confirmed directly on WhatsApp.`
            : "Every order is safely recorded and confirmed directly with our team on WhatsApp."}
        </p>
      </div>

      {/* Quick-Inspect Tasting Sheet Modal */}
      {inspecting && (() => {
        const itx = getProductText(inspecting, locale);
        return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/72 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-title"
          onClick={() => setInspecting(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-3xl border p-7 sm:p-9 space-y-6 soft-oasis-shadow ${
              isDark
                ? "bg-[#291B14] border-[#B88B4A]/45 text-[#EFE3CE]"
                : "bg-[#EDE3D0] border-[#8B6441]/35 text-[#2D1C14]"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <h3 id="inspect-title" className={`font-semibold text-3xl sm:text-4xl ${locale === "bn" ? "font-bn" : "font-serif"}`}>
                    {itx.name}
                  </h3>
                  <span className="font-arabic text-2xl text-[#B88B4A]">
                    {inspecting.arabic}
                  </span>
                </div>
                <p className={`font-ui text-sm mt-1 ${locale === "bn" ? "font-bn" : ""} ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                  {itx.origin} ·{" "}
                  {locale === "bn"
                    ? `${formatRipeness(inspecting.ripeness, locale)} ধাপ`
                    : `${inspecting.ripeness} stage`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label={locale === "bn" ? "বন্ধ করুন" : "Close tasting sheet"}
                className="p-2 rounded-full border brass-rule hover:bg-[#B88B4A]/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-base sm:text-lg leading-relaxed ${locale === "bn" ? "font-bn" : ""}`}>{itx.story}</p>

            <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y brass-rule font-ui text-xs tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
              <div>
                <div className="opacity-70">{locale === "bn" ? "গ্লাইসেমিক ইনডেক্স" : "Glycemic Index"}</div>
                <div className="font-semibold text-sm mt-0.5">{localizeGi(inspecting.giApprox, locale)}</div>
              </div>
              <div>
                <div className="opacity-70">{locale === "bn" ? "ডায়েটারি ফাইবার" : "Dietary Fiber"}</div>
                <div className="font-semibold text-sm mt-0.5">{localizeUnitG(inspecting.fiberG, locale)}</div>
              </div>
              <div>
                <div className="opacity-70">{locale === "bn" ? "পটাশিয়াম" : "Potassium"}</div>
                <div className="font-semibold text-sm mt-0.5">{localizeUnitG(inspecting.potassiumMg, locale)}</div>
              </div>
              <div>
                <div className="opacity-70">{locale === "bn" ? "অ্যান্টিঅক্সিডেন্ট" : "Antioxidants"}</div>
                <div className="font-semibold text-sm mt-0.5">{formatAntioxidant(inspecting.antioxidant, locale)}</div>
              </div>
            </div>

            <div className={`space-y-1 ${locale === "bn" ? "font-bn" : ""}`}>
              <div className="font-ui text-xs font-semibold text-[#C87B2D]">
                {locale === "bn" ? "যা দিয়ে খেতে সবচেয়ে ভালো লাগে" : "Suggested Ritual Pairing"}
              </div>
              <p className="text-base">{itx.pairing}</p>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <div className={`font-ui tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
                <span className="text-2xl font-bold">
                  {formatBdt(inspecting.samplePriceBdt, locale, true)}
                </span>
                <span className="text-xs ml-2 opacity-75">{formatWeight(inspecting.packWeight, locale)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  ambientAudio.playTap(520);
                  onAddToBox(inspecting);
                  setInspecting(null);
                }}
                className={`px-6 py-3 rounded-full font-ui text-sm font-semibold transition ${
                  locale === "bn" ? "font-bn" : ""
                } ${
                  isDark
                    ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                    : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                }`}
              >
                {locale === "bn" ? "ইফতার বক্সে যুক্ত করুন" : "Add to Iftar Box"}
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </section>
  );
}
