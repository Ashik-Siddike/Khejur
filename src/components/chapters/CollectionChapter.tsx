"use client";

import { useState, useMemo } from "react";
import { Plus, X, MapPin, Sparkles, ChevronLeft, ChevronRight, Images } from "lucide-react";
import type { CategoryRecord, ProductRecord, ProductVariantRecord } from "@/lib/types";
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
  categories: CategoryRecord[];
  products: ProductRecord[];
  stockUrgencyText?: string;
  onAddToBox: (variety: ProductRecord, variant?: ProductVariantRecord) => void;
}

function getDefaultVariant(item: ProductRecord): ProductVariantRecord | undefined {
  const active = (item.variants || []).filter((v) => v.isActive);
  if (active.length === 0) return undefined;
  return active.find((v) => v.isDefault) ?? active[0];
}

function getAllImages(item: ProductRecord): string[] {
  const urls: string[] = [];
  if (item.imageUrl) urls.push(item.imageUrl);
  for (const g of item.galleryUrls || []) {
    if (g && !urls.includes(g)) urls.push(g);
  }
  return urls;
}

export function CollectionChapter({
  atmosphere,
  locale,
  categories,
  products,
  stockUrgencyText,
  onAddToBox,
}: CollectionChapterProps) {
  const isDark = atmosphere === "maghrib";
  const isBn = locale === "bn";
  const [category, setCategory] = useState<string>("all");
  const [selectedVariantByProd, setSelectedVariantByProd] = useState<Record<string, string>>({});
  const [inspecting, setInspecting] = useState<ProductRecord | null>(null);
  const [modalImgIdx, setModalImgIdx] = useState(0);

  // Only show visible categories that exist in DB (plus "All Harvests")
  const visibleCategories = useMemo(
    () => categories.filter((c) => c.isVisible).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const visibleCatIds = useMemo(
    () => new Set(visibleCategories.map((c) => c.id)),
    [visibleCategories]
  );

  const activeCategoryObj = useMemo(
    () => (category === "all" ? null : visibleCategories.find((c) => c.id === category) ?? null),
    [category, visibleCategories]
  );

  // Respect hidden categories + per-category sorting (`categorySortOrder`) vs global sorting (`sortOrder`)!
  const filtered = useMemo(() => {
    const visibleProducts = products.filter(
      (p) => visibleCategories.length === 0 || visibleCatIds.has(p.category)
    );
    if (category === "all") {
      return [...visibleProducts].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return visibleProducts
      .filter((p) => p.category === category)
      .sort((a, b) => (a.categorySortOrder ?? a.sortOrder) - (b.categorySortOrder ?? b.sortOrder));
  }, [category, products, visibleCategories.length, visibleCatIds]);

  const getActiveVariant = (item: ProductRecord): ProductVariantRecord | undefined => {
    const active = (item.variants || []).filter((v) => v.isActive);
    if (active.length === 0) return undefined;
    const pickedId = selectedVariantByProd[item.id];
    return active.find((v) => v.id === pickedId) ?? getDefaultVariant(item);
  };

  const openInspect = (item: ProductRecord) => {
    ambientAudio.playTap(440);
    setModalImgIdx(0);
    setInspecting(item);
  };

  return (
    <section
      id="collection"
      className={`relative py-24 sm:py-32 surface-grain transition-colors duration-700 ${
        isDark ? "surface-grain-dark bg-[#2F2018] text-[#EFE3CE]" : "bg-[#EAE0CE] text-[#2D1C14]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 space-y-12">
        {/* Heading + Dynamic Category Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  isBn
                    ? "font-bn font-bold text-[clamp(2.1rem,4.2vw,3.6rem)] leading-[1.18]"
                    : "font-display text-[clamp(2.4rem,4.6vw,4.1rem)] leading-[1.06]"
                }
              >
                {isBn ? "বাছাইকৃত খেজুর সংগ্রহ" : "The Curated Collection"}
              </h2>
              <span className={`font-arabic text-2xl sm:text-3xl ${isDark ? "text-[#DC9B48]" : "text-[#7C4227]"}`}>
                اَلْمَجْمُوعَة
              </span>
            </div>
            <p
              className={`text-lg max-w-[58ch] ${isBn ? "font-bn" : ""} ${
                isDark ? "text-[#CDB99C] font-medium" : "text-[#583F2F]"
              }`}
            >
              {activeCategoryObj
                ? isBn
                  ? activeCategoryObj.descriptionBn || activeCategoryObj.descriptionEn
                  : activeCategoryObj.descriptionEn || activeCategoryObj.descriptionBn
                : isBn
                ? "স্বাদ, আর্দ্রতা ও ঐতিহ্য অনুযায়ী সাজানো প্রতিটি জাত। ওজন নির্বাচন করুন অথবা বিস্তারিত জানতে ছবিতে ক্লিক করুন।"
                : "Single-origin harvests arranged by flavor, moisture, and ritual. Pick your preferred pack weight or tap any date to view its gallery and tasting notes."}
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter date varieties"
          >
            <button
              type="button"
              role="tab"
              aria-selected={category === "all"}
              onClick={() => {
                ambientAudio.playTap(380);
                setCategory("all");
              }}
              className={`px-4 py-2 rounded-full font-ui text-xs font-semibold border transition ${
                isBn ? "font-bn" : ""
              } ${
                category === "all"
                  ? isDark
                    ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                    : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                  : isDark
                  ? "border-[#B88B4A]/35 text-[#CDB99C] hover:border-[#DC9B48]"
                  : "border-[#8B6441]/35 text-[#583F2F] hover:border-[#2D1C14]"
              }`}
            >
              {isBn ? CATEGORIES_BN.all ?? "সবগুলো" : "All Harvests"}
            </button>
            {visibleCategories.map((c) => {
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
                    isBn ? "font-bn" : ""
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
                  {isBn ? c.nameBn || CATEGORIES_BN[c.id] || c.nameEn : c.nameEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Open Museum Plinth Grid */}
        {filtered.length === 0 ? (
          <div className="py-14 text-center rounded-3xl border brass-rule font-ui text-sm opacity-80">
            {isBn ? "এই ক্যাটাগরিতে বর্তমানে কোনো খেজুর নেই।" : "No harvests are currently listed in this category."}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {filtered.map((item) => {
              const tx = getProductText(item, locale);
              const badgeText = formatBadge(item.badge, locale);
              const allImgs = getAllImages(item);
              const activeVariants = (item.variants || []).filter((v) => v.isActive);
              const selectedVar = getActiveVariant(item);
              const displayPrice = selectedVar ? selectedVar.priceBdt : item.samplePriceBdt;
              const comparePrice = selectedVar
                ? selectedVar.comparePriceBdt
                : item.originalPriceBdt;
              const displayWeight = selectedVar ? selectedVar.label : item.packWeight;
              const displayStock = selectedVar ? selectedVar.stockQty : item.stockQty;
              const outOfStock = displayStock <= 0;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between gap-5 pt-6 border-t brass-rule"
                >
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => openInspect(item)}
                      className={`w-full aspect-[5/4] rounded-2xl border overflow-hidden relative flex items-center justify-center transition-transform duration-500 group-hover:-translate-y-1 ${
                        isDark
                          ? "bg-[#251811] border-[#B88B4A]/28"
                          : "bg-[#DFCEB4] border-[#8B6441]/22"
                      }`}
                    >
                      {allImgs[0] ? (
                        <img
                          src={allImgs[0]}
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
                          <ellipse cx="112" cy="136" rx="68" ry="12" fill="#24150D" opacity="0.22" />
                          <ellipse cx="140" cy="90" rx="32" ry="44" transform="rotate(24 140 90)" fill={item.skinHex} opacity="0.88" />
                          <ellipse cx="98" cy="88" rx="38" ry="52" transform="rotate(-12 98 88)" fill={`url(#var-${item.id})`} />
                          <ellipse cx="82" cy="66" rx="7" ry="18" transform="rotate(-24 82 66)" fill="#F0E3CC" opacity="0.28" />
                          <path d="M104 46 C94 74 106 106 96 130" stroke="#241008" strokeWidth="1.4" fill="none" opacity="0.32" />
                        </svg>
                      )}

                      <span
                        className={`absolute top-3.5 right-3.5 font-ui text-xs font-semibold px-2.5 py-1 rounded-full ${
                          isBn ? "font-bn" : ""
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
                            isBn ? "font-bn" : ""
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          {badgeText}
                        </span>
                      )}

                      {allImgs.length > 1 && (
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 font-ui text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#291B14]/75 text-[#EFE3CE]">
                          <Images className="w-3 h-3" />
                          {isBn ? toBnDigits(allImgs.length) : allImgs.length}
                        </span>
                      )}
                    </button>

                    {/* Info */}
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className={`font-semibold text-2xl sm:text-[1.6rem] ${isBn ? "font-bn" : "font-serif"}`}>
                          <button
                            type="button"
                            onClick={() => openInspect(item)}
                            className="hover:underline text-left"
                          >
                            {tx.name}
                          </button>
                        </h3>
                        <span className="font-arabic text-xl text-[#B88B4A] shrink-0">
                          {item.arabic}
                        </span>
                      </div>

                      <div className={`flex items-center gap-1.5 font-ui text-xs font-medium ${isBn ? "font-bn" : ""} ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                        <MapPin className="w-3.5 h-3.5 text-[#C87B2D] shrink-0" />
                        {tx.origin}
                      </div>

                      <p
                        className={`text-sm sm:text-base leading-relaxed ${isBn ? "font-bn" : ""} ${
                          isDark ? "text-[#CDB99C] font-medium" : "text-[#4D3627]"
                        }`}
                      >
                        {tx.flavorNotes.join(" · ")} — {tx.texture}
                      </p>

                      {/* Variant Selector Pills (e.g. 500 g | 1 kg | 2 kg) */}
                      {activeVariants.length > 1 && (
                        <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label={`Pack size for ${item.name}`}>
                          {activeVariants.map((v) => {
                            const active = selectedVar?.id === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => {
                                  ambientAudio.playTap(460);
                                  setSelectedVariantByProd((prev) => ({ ...prev, [item.id]: v.id }));
                                }}
                                className={`px-2.5 py-1 rounded-full font-ui text-xs font-semibold border transition ${
                                  active
                                    ? isDark
                                      ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                                      : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                                    : isDark
                                    ? "border-[#B88B4A]/35 text-[#CDB99C] hover:border-[#DC9B48]"
                                    : "border-[#8B6441]/35 text-[#583F2F] hover:border-[#2D1C14]"
                                } ${v.stockQty <= 0 ? "opacity-45 line-through" : ""}`}
                              >
                                {formatWeight(v.label, locale)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer price & action */}
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <div className={`font-ui tabular-nums ${isBn ? "font-bn" : ""}`}>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-semibold">
                          {formatBdt(displayPrice, locale, false)}
                        </span>
                        {comparePrice && comparePrice > displayPrice && (
                          <span className="text-xs line-through opacity-55">
                            {formatBdt(comparePrice, locale, false)}
                          </span>
                        )}
                      </div>
                      <div className={`text-xs ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                        {formatWeight(displayWeight, locale)} · GI{" "}
                        {isBn ? toBnDigits(item.giApprox.split(" ")[0]) : item.giApprox.split(" ")[0]}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => {
                        ambientAudio.playTap(520);
                        onAddToBox(item, selectedVar);
                      }}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-ui text-xs font-semibold transition disabled:opacity-45 ${
                        isBn ? "font-bn" : ""
                      } ${
                        isDark
                          ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                          : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {outOfStock
                        ? isBn
                          ? "স্টক শেষ"
                          : "Sold Out"
                        : isBn
                        ? "বক্সে রাখুন"
                        : "Add to Box"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <p
          className={`font-ui text-xs pt-4 border-t brass-rule ${isBn ? "font-bn" : ""} ${
            isDark ? "text-[#CDB99C]" : "text-[#583F2F]"
          }`}
        >
          {isBn
            ? "প্রতিটি অর্ডার নিরাপদে সংরক্ষণ করা হয় এবং bKash, Nagad বা ক্যাশ অন ডেলিভারিতে WhatsApp-এর মাধ্যমে নিশ্চিত করা হয়।"
            : stockUrgencyText
            ? `${stockUrgencyText} · Confirm via bKash, Nagad, Rocket, COD, or WhatsApp.`
            : "Every order is safely recorded and confirmed via bKash, Nagad, Rocket, COD, or WhatsApp."}
        </p>
      </div>

      {/* Quick-Inspect Tasting Sheet Modal with Multi-Image Gallery & Variant Switcher */}
      {inspecting && (() => {
        const itx = getProductText(inspecting, locale);
        const modalImgs = getAllImages(inspecting);
        const safeIdx = modalImgs.length > 0 ? modalImgIdx % modalImgs.length : 0;
        const activeVariants = (inspecting.variants || []).filter((v) => v.isActive);
        const selectedVar = getActiveVariant(inspecting);
        const modalPrice = selectedVar ? selectedVar.priceBdt : inspecting.samplePriceBdt;
        const modalCompare = selectedVar ? selectedVar.comparePriceBdt : inspecting.originalPriceBdt;
        const modalWeight = selectedVar ? selectedVar.label : inspecting.packWeight;
        const modalStock = selectedVar ? selectedVar.stockQty : inspecting.stockQty;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/72 backdrop-blur-sm overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspect-title"
            onClick={() => setInspecting(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-2xl rounded-3xl border p-6 sm:p-8 space-y-5 soft-oasis-shadow my-auto ${
                isDark
                  ? "bg-[#291B14] border-[#B88B4A]/45 text-[#EFE3CE]"
                  : "bg-[#EDE3D0] border-[#8B6441]/35 text-[#2D1C14]"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <h3 id="inspect-title" className={`font-semibold text-3xl sm:text-4xl ${isBn ? "font-bn" : "font-serif"}`}>
                      {itx.name}
                    </h3>
                    <span className="font-arabic text-2xl text-[#B88B4A]">
                      {inspecting.arabic}
                    </span>
                  </div>
                  <p className={`font-ui text-sm mt-1 ${isBn ? "font-bn" : ""} ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                    {itx.origin} ·{" "}
                    {isBn
                      ? `${formatRipeness(inspecting.ripeness, locale)} ধাপ`
                      : `${inspecting.ripeness} stage`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspecting(null)}
                  aria-label={isBn ? "বন্ধ করুন" : "Close tasting sheet"}
                  className="p-2 rounded-full border brass-rule hover:bg-[#B88B4A]/20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Multi-Image Gallery Viewer */}
              {modalImgs.length > 0 && (
                <div className="space-y-2.5">
                  <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border brass-rule bg-[#DFCEB4]">
                    <img
                      src={modalImgs[safeIdx]}
                      alt={`${inspecting.name} view ${safeIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {modalImgs.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setModalImgIdx((i) => (i - 1 + modalImgs.length) % modalImgs.length)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#291B14]/75 text-[#EFE3CE] hover:bg-[#291B14]"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setModalImgIdx((i) => (i + 1) % modalImgs.length)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#291B14]/75 text-[#EFE3CE] hover:bg-[#291B14]"
                          aria-label="Next image"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                  {modalImgs.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {modalImgs.map((url, idx) => (
                        <button
                          key={url + idx}
                          type="button"
                          onClick={() => setModalImgIdx(idx)}
                          className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition ${
                            idx === safeIdx ? "border-[#B88B4A]" : "border-transparent opacity-65 hover:opacity-100"
                          }`}
                        >
                          <img src={url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className={`text-base leading-relaxed ${isBn ? "font-bn" : ""}`}>{itx.story}</p>

              {/* Variant Selection inside modal */}
              {activeVariants.length > 0 && (
                <div className="space-y-2">
                  <div className={`font-ui text-xs font-semibold opacity-75 ${isBn ? "font-bn" : ""}`}>
                    {isBn ? "প্যাকের ওজন নির্বাচন করুন" : "Select Pack Size"}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeVariants.map((v) => {
                      const active = selectedVar?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() =>
                            setSelectedVariantByProd((prev) => ({ ...prev, [inspecting.id]: v.id }))
                          }
                          className={`px-4 py-2 rounded-full font-ui text-xs font-semibold border transition ${
                            active
                              ? isDark
                                ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                                : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                              : "border-[#8B6441]/40 hover:border-[#2D1C14]"
                          }`}
                        >
                          {formatWeight(v.label, locale)} · {formatBdt(v.priceBdt, locale, false)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 border-y brass-rule font-ui text-xs tabular-nums ${isBn ? "font-bn" : ""}`}>
                <div>
                  <div className="opacity-70">{isBn ? "গ্লাইসেমিক ইনডেক্স" : "Glycemic Index"}</div>
                  <div className="font-semibold text-sm mt-0.5">{localizeGi(inspecting.giApprox, locale)}</div>
                </div>
                <div>
                  <div className="opacity-70">{isBn ? "ডায়েটারি ফাইবার" : "Dietary Fiber"}</div>
                  <div className="font-semibold text-sm mt-0.5">{localizeUnitG(inspecting.fiberG, locale)}</div>
                </div>
                <div>
                  <div className="opacity-70">{isBn ? "পটাশিয়াম" : "Potassium"}</div>
                  <div className="font-semibold text-sm mt-0.5">{localizeUnitG(inspecting.potassiumMg, locale)}</div>
                </div>
                <div>
                  <div className="opacity-70">{isBn ? "অ্যান্টিঅক্সিডেন্ট" : "Antioxidants"}</div>
                  <div className="font-semibold text-sm mt-0.5">{formatAntioxidant(inspecting.antioxidant, locale)}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className={`font-ui tabular-nums ${isBn ? "font-bn" : ""}`}>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{formatBdt(modalPrice, locale, false)}</span>
                    {modalCompare && modalCompare > modalPrice && (
                      <span className="text-sm line-through opacity-55">
                        {formatBdt(modalCompare, locale, false)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs opacity-75">
                    {formatWeight(modalWeight, locale)} ·{" "}
                    {modalStock > 0
                      ? isBn
                        ? `স্টক আছে (${toBnDigits(modalStock)})`
                        : `${modalStock} in stock`
                      : isBn
                      ? "স্টক শেষ"
                      : "Out of stock"}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={modalStock <= 0}
                  onClick={() => {
                    ambientAudio.playTap(520);
                    onAddToBox(inspecting, selectedVar);
                    setInspecting(null);
                  }}
                  className={`px-6 py-3 rounded-full font-ui text-sm font-semibold transition disabled:opacity-45 ${
                    isBn ? "font-bn" : ""
                  } ${
                    isDark
                      ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                      : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                  }`}
                >
                  {modalStock <= 0
                    ? isBn
                      ? "স্টক শেষ"
                      : "Sold Out"
                    : isBn
                    ? "ইফতার বক্সে যুক্ত করুন"
                    : "Add to Iftar Box"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
