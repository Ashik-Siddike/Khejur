"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { Coffee, Check } from "lucide-react";
import type { ProductRecord } from "@/lib/types";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { formatBdt, formatWeight, getProductText } from "@/lib/i18nBn";

interface PairingFinderChapterProps {
  atmosphere: Atmosphere;
  locale: Locale;
  products: ProductRecord[];
  onAddToBox: (variety: ProductRecord) => void;
}

export function PairingFinderChapter({
  atmosphere,
  locale,
  products,
  onAddToBox,
}: PairingFinderChapterProps) {
  const isDark = atmosphere === "maghrib";
  const videoRef = useRef<HTMLVideoElement>(null);
  const [bite, setBite] = useState<"soft" | "balanced" | "chewy">("soft");
  const [sweet, setSweet] = useState<"subtle" | "rich">("rich");
  const [moment, setMoment] = useState<"iftar" | "morning" | "gift">("iftar");

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      if (mq.matches) {
        vid.pause();
      } else {
        vid.play().catch(() => {});
      }
    };
    syncMotion();
    mq.addEventListener("change", syncMotion);
    return () => mq.removeEventListener("change", syncMotion);
  }, []);

  const match = useMemo(() => {
    const targetChew = bite === "soft" ? 1.5 : bite === "balanced" ? 3 : 4.5;
    const targetSweet = sweet === "subtle" ? 2.5 : 4.7;

    let best = products[0];
    let bestScore = -Infinity;

    for (const v of products) {
      let score = 10 - Math.abs(v.chew - targetChew) * 1.8 - Math.abs(v.sweetness - targetSweet) * 1.5;
      if (moment === "morning" && v.category === "sacred") score += 2.6;
      if (moment === "gift" && v.category === "royal") score += 2.6;
      if (moment === "iftar" && v.ripeness === "Rutab") score += 2.2;
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }, [bite, sweet, moment, products]);

  if (!match) return null;
  const mtx = getProductText(match, locale);

  return (
    <section
      id="finder"
      className={`relative overflow-hidden min-h-[680px] lg:min-h-[790px] flex items-center py-20 sm:py-24 transition-colors duration-700 ${
        isDark ? "bg-[#291B14] text-[#EFE3CE]" : "bg-[#DFCEB4] text-[#2D1C14]"
      }`}
    >
      {/* Living locked-camera Arabian desert oasis loop video */}
      <video
        ref={videoRef}
        src="/videos/desert-oasis-loop.mp4"
        poster="/videos/desert-oasis-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover object-[78%_28%] lg:object-center transition-all duration-700 ${
          isDark ? "brightness-[0.68] saturate-[0.88] contrast-[1.06]" : "brightness-[0.98] saturate-[0.92]"
        }`}
      />

      {/* Desktop directional readability scrim (keeps swaying palm oasis crisp on top-right!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block transition-opacity duration-700"
        style={{
          background: isDark
            ? "linear-gradient(100deg, rgba(41,27,20,0.88) 0%, rgba(41,27,20,0.68) 42%, rgba(41,27,20,0.28) 74%, rgba(41,27,20,0.18) 100%)"
            : "linear-gradient(100deg, rgba(237,227,208,0.88) 0%, rgba(237,227,208,0.64) 40%, rgba(237,227,208,0.16) 72%, rgba(237,227,208,0.04) 100%)",
        }}
      />

      {/* Mobile vertical readability scrim (lets top horizon + palm oasis breathe above controls) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:hidden transition-opacity duration-700"
        style={{
          background: isDark
            ? "linear-gradient(to bottom, rgba(41,27,20,0.24) 0%, rgba(41,27,20,0.68) 38%, rgba(41,27,20,0.86) 100%)"
            : "linear-gradient(to bottom, rgba(237,227,208,0.22) 0%, rgba(237,227,208,0.68) 38%, rgba(237,227,208,0.84) 100%)",
        }}
      />

      {/* Soft top/bottom atmospheric feather blending seamlessly into adjacent chapters */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 sm:h-24"
        style={{
          background: isDark
            ? "linear-gradient(to bottom, rgba(41,27,20,0.92), rgba(41,27,20,0))"
            : "linear-gradient(to bottom, rgba(223,206,180,0.90), rgba(223,206,180,0))",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24"
        style={{
          background: isDark
            ? "linear-gradient(to top, rgba(41,27,20,0.92), rgba(41,27,20,0))"
            : "linear-gradient(to top, rgba(223,206,180,0.90), rgba(223,206,180,0))",
        }}
      />

      <div className="max-w-7xl mx-auto w-full px-6 sm:px-10 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-end pt-10 lg:pt-0">
        {/* Left: 3 crisp selectors framed over calm wind-swept dunes */}
        <div className="lg:col-span-6 lg:self-center space-y-7 sm:space-y-8">
          <div className="space-y-3">
            <h2
              className={
                locale === "bn"
                  ? "font-bn font-bold text-[clamp(2.1rem,3.8vw,3.3rem)] leading-[1.18]"
                  : "font-display text-[clamp(2.3rem,4vw,3.6rem)] leading-[1.08]"
              }
            >
              {locale === "en" ? "Find Your Khajur" : "আপনার পছন্দের খেজুর খুঁজুন"}
            </h2>
            <p className={`text-base sm:text-lg max-w-[44ch] ${locale === "bn" ? "font-bn" : ""} ${isDark ? "text-[#EFE3CE]/90 font-medium" : "text-[#4D3627]"}`}>
              {locale === "en"
                ? "Three quiet cues match your palate to the harvest crafted for it."
                : "তিনটি সহজ পছন্দ থেকে খুঁজে নিন আপনার রুচির সাথে মানানসই খেজুর।"}
            </p>
          </div>

          {/* Q1 */}
          <div className="space-y-3">
            <div className={`font-ui text-sm font-semibold ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn" ? "কেমন নরম খেজুর পছন্দ?" : "Preferred bite"}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "soft", label: locale === "bn" ? "মুখে গলে যাওয়া নরম" : "Meltingly Soft" },
                { id: "balanced", label: locale === "bn" ? "রসালো ও কোমল" : "Plump & Supple" },
                { id: "chewy", label: locale === "bn" ? "দৃঢ় ও চিবিয়ে খাওয়ার" : "Firm & Chewy" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(360);
                    setBite(opt.id as typeof bite);
                  }}
                  className={`px-4 py-2 rounded-full font-ui text-sm font-medium border backdrop-blur-sm transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    bite === opt.id
                      ? isDark
                        ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                        : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                      : isDark
                      ? "bg-[#291B14]/55 text-[#EFE3CE] border-[#B88B4A]/45 hover:border-[#DC9B48]"
                      : "bg-[#EDE3D0]/78 text-[#2D1C14] border-[#8B6441]/40 hover:border-[#2D1C14]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Q2 */}
          <div className="space-y-3">
            <div className={`font-ui text-sm font-semibold ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn" ? "মিষ্টতার মাত্রা" : "Sweetness register"}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "subtle", label: locale === "bn" ? "পরিমিত ও হালকা মিষ্টি" : "Subtle & Clean" },
                { id: "rich", label: locale === "bn" ? "ঘন ক্যারামেল ও মধুমিষ্ট" : "Deep Caramel Honey" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(400);
                    setSweet(opt.id as typeof sweet);
                  }}
                  className={`px-4 py-2 rounded-full font-ui text-sm font-medium border backdrop-blur-sm transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    sweet === opt.id
                      ? isDark
                        ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                        : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                      : isDark
                      ? "bg-[#291B14]/55 text-[#EFE3CE] border-[#B88B4A]/45 hover:border-[#DC9B48]"
                      : "bg-[#EDE3D0]/78 text-[#2D1C14] border-[#8B6441]/40 hover:border-[#2D1C14]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Q3 */}
          <div className="space-y-3">
            <div className={`font-ui text-sm font-semibold ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn" ? "কোন উপলক্ষ্যে নেবেন?" : "The occasion"}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "iftar", label: locale === "bn" ? "প্রতিদিনের ইফতার" : "Daily Iftar" },
                { id: "morning", label: locale === "bn" ? "সকালের সুন্নাহ ও সুস্থতা" : "Morning Wellness" },
                { id: "gift", label: locale === "bn" ? "ঈদ ও প্রিয়জনের উপহার" : "Luxury Gifting" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(440);
                    setMoment(opt.id as typeof moment);
                  }}
                  className={`px-4 py-2 rounded-full font-ui text-sm font-medium border backdrop-blur-sm transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    moment === opt.id
                      ? isDark
                        ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                        : "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                      : isDark
                      ? "bg-[#291B14]/55 text-[#EFE3CE] border-[#B88B4A]/45 hover:border-[#DC9B48]"
                      : "bg-[#EDE3D0]/78 text-[#2D1C14] border-[#8B6441]/40 hover:border-[#2D1C14]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right (lower-right so the swaying desert palm oasis stays framed clearly above!) */}
        <div
          className={`lg:col-span-5 lg:col-start-8 lg:mt-48 rounded-3xl border backdrop-blur-md p-6 sm:p-8 space-y-5 soft-oasis-shadow transition-colors duration-700 ${
            isDark
              ? "bg-[#2C1D15]/82 border-[#B88B4A]/42"
              : "bg-[#EDE3D0]/86 border-[#8B6441]/30"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className={`inline-flex items-center gap-1.5 font-ui text-xs font-semibold text-[#B56E42] ${locale === "bn" ? "font-bn" : ""}`}>
              <Check className="w-4 h-4" />
              {locale === "bn" ? "আপনার জন্য সেরা পছন্দ" : "Your Harvest Match"}
            </span>
            <span className="font-arabic text-2xl text-[#B88B4A]">
              {match.arabic}
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-5">
            {match.imageUrl ? (
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 border shadow-sm ${
                  isDark ? "border-[#B88B4A]/40 bg-[#241711]" : "border-[#8B6441]/25 bg-[#DFCEB4]"
                }`}
              >
                <img
                  src={match.imageUrl}
                  alt={mtx.name}
                  className="w-full h-full object-cover transition-transform duration-500"
                />
              </div>
            ) : (
              <span
                className="w-16 h-20 rounded-full shrink-0 border border-[#EFE3CE]/25"
                style={{
                  background: `radial-gradient(circle at 35% 30%, ${match.highlightHex}, ${match.skinHex})`,
                }}
              />
            )}
            <div className="min-w-0">
              <h3 className={`font-semibold text-2xl sm:text-3xl leading-tight ${locale === "bn" ? "font-bn" : "font-serif"}`}>{mtx.name}</h3>
              <div className={`font-ui text-xs sm:text-sm mt-1 ${locale === "bn" ? "font-bn" : ""} ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                {mtx.origin} · {mtx.texture}
              </div>
            </div>
          </div>

          <p className={`text-sm sm:text-base leading-relaxed ${locale === "bn" ? "font-bn" : ""} ${isDark ? "text-[#EFE3CE]/90" : "text-[#4D3627]"}`}>
            {mtx.story}
          </p>

          <div className={`flex items-center gap-3 pt-3 border-t brass-rule font-ui text-xs sm:text-sm ${locale === "bn" ? "font-bn" : ""}`}>
            <Coffee className="w-4 h-4 text-[#B88B4A] shrink-0" />
            <span>
              <strong>{locale === "bn" ? "যা দিয়ে মানাবে:" : "Pair with:"}</strong> {mtx.pairing}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <div className={`font-ui tabular-nums flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2 min-w-0 ${locale === "bn" ? "font-bn" : ""}`}>
              <span className="text-xl font-bold whitespace-nowrap">{formatBdt(match.samplePriceBdt, locale, true)}</span>
              <span className="text-xs opacity-75 whitespace-nowrap">{formatWeight(match.packWeight, locale)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                ambientAudio.playTap(520);
                onAddToBox(match);
              }}
              className={`px-5 py-2.5 rounded-full font-ui text-sm font-semibold whitespace-nowrap shrink-0 transition ${
                locale === "bn" ? "font-bn" : ""
              } ${
                isDark
                  ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                  : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
              }`}
            >
              {locale === "bn" ? "বক্সে যুক্ত করুন" : "Add Match to Box"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
