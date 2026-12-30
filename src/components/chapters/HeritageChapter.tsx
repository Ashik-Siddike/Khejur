"use client";

import { useState } from "react";
import { BookOpen, FlaskConical } from "lucide-react";
import { HERITAGE_ENTRIES } from "@/lib/datesData";
import type { Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { HERITAGE_BN } from "@/lib/i18nBn";

interface HeritageChapterProps {
  locale: Locale;
}

export function HeritageChapter({ locale }: HeritageChapterProps) {
  const [mode, setMode] = useState<"scripture" | "science">("scripture");

  const visibleEntries = HERITAGE_ENTRIES.filter((entry) => entry.mode === mode);

  return (
    <section
      id="heritage"
      className="relative py-24 sm:py-32 bg-[#2D1C14] text-[#EFE3CE] overflow-hidden surface-grain surface-grain-dark"
    >
      {/* Subtle carved Mashrabiya background aperture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mashrabiya-lattice opacity-25"
        style={{
          maskImage: "radial-gradient(ellipse 60% 70% at 80% 50%, rgba(0,0,0,0.9), transparent)",
          WebkitMaskImage:
            "radial-gradient(ellipse 60% 70% at 80% 50%, rgba(0,0,0,0.9), transparent)",
        }}
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 space-y-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  locale === "bn"
                    ? "font-bn font-bold text-[clamp(2.1rem,4.2vw,3.6rem)] text-[#EFE3CE] leading-[1.18]"
                    : "font-display text-[clamp(2.4rem,4.5vw,4rem)] text-[#EFE3CE] leading-[1.08]"
                }
              >
                {locale === "en" ? "Revelation and Time" : "ওহী ও সময়ের পাতায়"}
              </h2>
              <span className="font-arabic text-2xl sm:text-3xl text-[#DC9B48]">
                نَخْل وَبَرَكَة
              </span>
            </div>
            <p
              className={`text-lg font-medium text-[#CDB99C] max-w-[58ch] ${
                locale === "bn" ? "font-bn" : ""
              }`}
            >
              {locale === "en"
                ? "Across centuries, the date palm has bridged quiet devotion and human physiology—nourishing labor, welcoming guests, and gently ending every fast."
                : "শতাব্দীর পর শতাব্দী ধরে খেজুর গাছ আধ্যাত্মিকতা ও মানুষের শারীরিক সুস্থতার সেতুবন্ধন হয়ে আছে—রোজার ইফতার থেকে অতিথি আপ্যায়ন সবখানেই।"}
            </p>
          </div>

          {/* Toggle Scripture ↔ Science */}
          <div
            className="inline-flex p-1 rounded-full border border-[#B88B4A]/40 bg-[#23150F] self-start"
            role="tablist"
            aria-label="Heritage perspective"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "scripture"}
              onClick={() => {
                ambientAudio.playTap(340);
                setMode("scripture");
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-ui text-xs font-semibold transition ${
                mode === "scripture"
                  ? "bg-[#B88B4A] text-[#291B14]"
                  : "text-[#CDB99C] hover:text-[#EFE3CE]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {locale === "en" ? "Quran & Sunnah" : "কুরআন ও সুন্নাহ"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "science"}
              onClick={() => {
                ambientAudio.playTap(430);
                setMode("science");
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-ui text-xs font-semibold transition ${
                mode === "science"
                  ? "bg-[#B88B4A] text-[#291B14]"
                  : "text-[#CDB99C] hover:text-[#EFE3CE]"
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              {locale === "en" ? "Nutritional Wisdom" : "পুষ্টিবিজ্ঞান"}
            </button>
          </div>
        </div>

        {/* Two generous editorial columns separated by brass hairline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
          {visibleEntries.map((entry, idx) => {
            const bn = locale === "bn" ? HERITAGE_BN[entry.id] : undefined;
            const metrics = bn?.metrics ?? entry.metrics;
            return (
              <article
                key={entry.id}
                className={`flex flex-col justify-between gap-6 pt-8 border-t border-[#B88B4A]/40 ${
                  idx === 1 ? "lg:pt-8" : ""
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <span className={`font-ui text-xs font-semibold text-[#DC9B48] ${locale === "bn" ? "font-bn" : ""}`}>
                      {bn?.source ?? entry.source}
                    </span>
                    <span className="font-arabic text-2xl text-[#E5C69A]">
                      {entry.arabicTitle}
                    </span>
                  </div>

                  <h3 className={`font-semibold text-3xl text-[#EFE3CE] ${locale === "bn" ? "font-bn" : "font-serif"}`}>
                    {bn?.title ?? entry.title}
                  </h3>

                  <blockquote
                    className={`text-xl sm:text-[1.35rem] font-normal text-[#F2E7D3] leading-relaxed ${
                      locale === "bn" ? "font-bn" : "italic"
                    }`}
                  >
                    {locale === "bn" ? bn?.quote ?? entry.quote : `“${entry.quote}”`}
                  </blockquote>

                  <p className={`text-base font-medium text-[#CDB99C] leading-relaxed max-w-[54ch] ${locale === "bn" ? "font-bn" : ""}`}>
                    {bn?.context ?? entry.context}
                  </p>
                </div>

                {metrics && (
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#B88B4A]/22">
                    {metrics.map((m) => (
                      <div key={m.label}>
                        <div className={`font-ui text-xs text-[#CDB99C] ${locale === "bn" ? "font-bn" : ""}`}>{m.label}</div>
                        <div className={`font-ui text-sm font-semibold text-[#EFE3CE] tabular-nums mt-0.5 ${locale === "bn" ? "font-bn" : ""}`}>
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
