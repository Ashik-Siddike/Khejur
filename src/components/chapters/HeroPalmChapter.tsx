"use client";

import { ArrowDown, Sparkles } from "lucide-react";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";

interface HeroPalmChapterProps {
  brandName: string;
  atmosphere: Atmosphere;
  locale: Locale;
  heroStageLabel: string;
  heroProgress: number;
  onStartFlight: () => void;
}

/**
 * 280svh sticky cinematic scroll theater!
 * As the visitor scrolls down:
 *   0.00 - 0.34 -> Full majestic HD Date Palm seen from afar
 *   0.34 - 0.62 -> Camera glides right into the hanging real golden kadi (bunch)
 *   0.62 - 0.80 -> Same-size blended hero date ripens through Kimri → Khalal → Rutab → Tamr
 *   0.80 - 1.00 -> Date detaches from stem & falls gracefully downward into the site!
 */
export function HeroPalmChapter({
  brandName,
  atmosphere,
  locale,
  heroProgress,
  onStartFlight,
}: HeroPalmChapterProps) {
  const isDark = atmosphere === "maghrib";

  return (
    <section
      id="canopy"
      className={`relative h-[360svh] w-full surface-grain transition-colors duration-700 ${
        isDark ? "surface-grain-dark bg-[#291B14]" : "bg-[#EDE3D0]"
      }`}
    >
      {/* Sticky full-viewport editorial stage; bottom copy on mobile, left copy on desktop */}
      <div className="sticky top-0 h-[100svh] w-full flex items-end lg:items-center overflow-hidden">
        {/* Soft desert dawn sunlight wash / Maghrib lantern halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? "radial-gradient(ellipse 64% 66% at 68% 38%, rgba(220,155,72,0.16), transparent 68%), radial-gradient(ellipse 52% 48% at 20% 72%, rgba(124,66,39,0.22), transparent 66%)"
              : "radial-gradient(ellipse 66% 72% at 68% 34%, rgba(228,198,144,0.52), transparent 68%), radial-gradient(ellipse 46% 44% at 14% 78%, rgba(199,147,97,0.18), transparent 65%)",
          }}
        />

        {/* Calm readable wash: bottom wash on mobile portrait, left wash on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] lg:hidden z-[5]"
          style={{
            background: isDark
              ? "linear-gradient(to top, rgba(41,27,20,0.96) 0%, rgba(41,27,20,0.88) 54%, transparent 100%)"
              : "linear-gradient(to top, rgba(237,227,208,0.96) 0%, rgba(237,227,208,0.88) 54%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-[58%] z-[5]"
          style={{
            background: isDark
              ? "linear-gradient(to right, rgba(41,27,20,0.92) 0%, rgba(41,27,20,0.68) 62%, transparent 100%)"
              : "linear-gradient(to right, rgba(237,227,208,0.92) 0%, rgba(237,227,208,0.68) 62%, transparent 100%)",
          }}
        />

        {/* Delicate Mashrabiya shadow drift */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 mashrabiya-lattice opacity-28"
          style={{
            maskImage: "linear-gradient(to left, rgba(0,0,0,0.65), transparent)",
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.65), transparent)",
          }}
        />

        {/* Persistent hero copy — bottom on mobile below the centered palm, LEFT on desktop */}
        <div className="relative z-30 max-w-7xl mx-auto w-full px-5 sm:px-10 pt-20 pb-14 lg:pb-12">
          <div className="max-w-md lg:max-w-lg space-y-3.5 sm:space-y-6">
            <div className="flex items-center gap-3">
              <span
                className={`font-arabic text-xl sm:text-3xl ${
                  isDark ? "text-[#DC9B48]" : "text-[#7C4227]"
                }`}
              >
                نَخْل وَتَمْر
              </span>
              <span className="h-[1px] w-12 sm:w-14 bg-[#B88B4A]/65" aria-hidden="true" />
            </div>

            <h1
              className={`text-[clamp(2.55rem,10.5vw,5.6rem)] leading-[1.02] ${
                /^[A-Za-z ]+$/.test(brandName) ? "font-display" : "font-serif font-bold"
              } ${
                isDark ? "text-[#EFE3CE]" : "text-[#2D1C14]"
              }`}
            >
              {brandName}
            </h1>

            <p
              className={`text-[0.98rem] sm:text-xl leading-snug sm:leading-relaxed max-w-[44ch] ${
                locale === "bn" ? "font-bn" : ""
              } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#4D3627]"}`}
            >
              {locale === "en"
                ? "Scroll closer to the palm canopy. Meet a single date hidden inside the golden bunch, watch it ripen under desert sun, and follow it through every chapter."
                : "নিচে স্ক্রল করে খেজুর গাছের আরও কাছে আসুন। সোনালি কাদির মাঝে লুকিয়ে থাকা একটি খেজুরকে মরুর রোদে পাকতে দেখুন, ঝরে পড়তে দেখুন, আর প্রতিটি অধ্যায়ে তার গল্প অনুসরণ করুন।"}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => {
                  ambientAudio.playTap(440);
                  onStartFlight();
                }}
                className={`inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-full font-ui text-xs sm:text-sm font-semibold transition shadow-sm ${
                  isDark
                    ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                    : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {locale === "en" ? "Approach the Bunch" : "কাদির কাছে যান"}
              </button>

              <a
                href="#anatomy"
                onClick={() => ambientAudio.playTap(380)}
                className={`inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 sm:py-3.5 rounded-full border font-ui text-xs sm:text-sm font-medium transition ${
                  isDark
                    ? "border-[#B88B4A]/55 text-[#EFE3CE] hover:bg-[#3A271D]"
                    : "border-[#8B6441]/50 text-[#2D1C14] hover:bg-[#DFCEB4]"
                }`}
              >
                {locale === "en" ? "Explore 3D Dates" : "৩ডি খেজুর দেখুন"}
                <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Initial scroll cue positioned cleanly beneath left hero column (never over palm base) */}
        <a
          href="#ripening"
          className={`hidden sm:flex absolute bottom-8 left-6 sm:left-10 z-30 items-center gap-3 font-ui text-xs transition-opacity duration-300 ${
            heroProgress > 0.12 ? "opacity-0 pointer-events-none" : "opacity-100"
          } ${isDark ? "text-[#CDB99C] hover:text-[#EFE3CE]" : "text-[#583F2F] hover:text-[#2D1C14]"}`}
        >
          <span className="block w-8 h-[1px] bg-[#B88B4A]/70" />
          <span>{locale === "en" ? "Scroll slowly to approach the palm" : "ধীরে নিচে স্ক্রল করে গাছের কাছে যান"}</span>
        </a>
      </div>
    </section>
  );
}
