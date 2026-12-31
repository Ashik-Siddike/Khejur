"use client";

import { useState } from "react";
import { Compass, Calendar, Mountain } from "lucide-react";
import type { OasisRegionRecord } from "@/lib/types";
import type { Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { OASIS_REGIONS_BN, toBnDigits } from "@/lib/i18nBn";

interface OasisTerroirChapterProps {
  locale: Locale;
  regions: OasisRegionRecord[];
}

const OASIS_BG_META: Record<string, { src: string; position: string; filter: string }> = {
  madinah: {
    src: "/images/oasis/oasis-madinah.jpg",
    position: "object-[65%_45%]",
    filter: "brightness(0.95) saturate(1.04)",
  },
  alula: {
    src: "/images/oasis/oasis-alula.jpg",
    position: "object-[72%_48%]",
    filter: "brightness(0.96) saturate(1.06)",
  },
  qassim: {
    src: "/images/oasis/oasis-qassim.jpg",
    position: "object-[68%_42%]",
    filter: "brightness(0.96) saturate(1.12) contrast(1.04)",
  },
  alahsa: {
    src: "/images/oasis/oasis-alahsa.jpg",
    position: "object-[55%_55%]",
    filter: "brightness(0.92) saturate(1.14) contrast(1.05)",
  },
};

export function OasisTerroirChapter({ locale, regions }: OasisTerroirChapterProps) {
  const [activeId, setActiveId] = useState(regions[1]?.id ?? regions[0]?.id ?? "alula");
  const region = regions.find((r) => r.id === activeId) ?? regions[0];
  if (!region) return null;
  const bnRegion = OASIS_REGIONS_BN[region.id];

  return (
    <section
      id="oasis"
      className="relative py-24 sm:py-32 min-h-[700px] lg:min-h-[780px] flex items-center text-[#EFE3CE] overflow-hidden bg-[#3E2215]"
    >
      {/* Photorealistic crossfading Arabian oasis backgrounds for all four regions */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {regions.map((item) => {
          const isCurrent = item.id === region.id;
          const meta = OASIS_BG_META[item.id] ?? OASIS_BG_META.alula;
          const src = item.imageUrl || meta.src;
          return (
            <img
              key={item.id}
              src={src}
              alt=""
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out ${meta.position} ${
                isCurrent ? "opacity-100 scale-100" : "opacity-0 scale-[1.03]"
              }`}
              style={{ filter: meta.filter }}
              loading={isCurrent ? "eager" : "lazy"}
            />
          );
        })}

        {/* Live DOM landing target centered gently in the open oasis vista */}
        <div
          id="oasis-date-target"
          aria-hidden="true"
          className="pointer-events-none absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2"
          style={{ left: "72%", top: "30%" }}
        />

        {/* Sunlit upper-left limestone wash for crisp dark headline + rich deep canyon warmth below */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(158deg, rgba(237,227,208,0.88) 0%, rgba(226,204,173,0.68) 28%, rgba(86,48,28,0.18) 64%, rgba(41,25,18,0.66) 100%)",
          }}
        />

        {/* Soft top & bottom seamless transition into #anatomy and #heritage */}
        <div
          className="absolute inset-x-0 top-0 h-20 sm:h-24"
          style={{
            background: "linear-gradient(to bottom, rgba(223,206,180,0.65), rgba(223,206,180,0))",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-24 sm:h-28"
          style={{
            background: "linear-gradient(to top, rgba(45,28,20,0.92), rgba(45,28,20,0))",
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto w-full px-6 sm:px-10 relative z-10 space-y-10 sm:space-y-12">
        <div className="max-w-3xl space-y-4">
          <div className="flex items-baseline gap-4 flex-wrap">
            <h2
              className={
                locale === "bn"
                  ? "font-bn font-bold text-[clamp(2.1rem,4.2vw,3.6rem)] text-[#2D1C14] leading-[1.18]"
                  : "font-display text-[clamp(2.4rem,4.6vw,4.2rem)] text-[#2D1C14] leading-[1.06]"
              }
            >
              {locale === "en" ? "Carved From Desert and Spring" : "মরুভূমি ও শীতল ঝর্ণার বরকত"}
            </h2>
            <span className="font-arabic text-2xl sm:text-3xl text-[#4D2412]">
              {region.arabic}
            </span>
          </div>
          <p
            className={`text-lg sm:text-xl font-medium text-[#2F1B12] max-w-[58ch] ${
              locale === "bn" ? "font-bn" : ""
            }`}
          >
            {locale === "en"
              ? "Extreme summer heat meets subterranean desert aquifers. Across four historic Arabian oases, soil chemistry shapes every nuance of sweetness, color, and chew."
              : "প্রখর মরু-রোদ আর ভূগর্ভস্থ শীতল পানির মিলনে আরবের চারটি ঐতিহাসিক মরূদ্যানে গড়ে ওঠে খেজুরের ভিন্ন ভিন্ন স্বাদ, রং ও সুবাস।"}
          </p>
        </div>

        {/* Region Tabs */}
        <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Arabian oasis regions">
          {regions.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  ambientAudio.playTap(350);
                  setActiveId(item.id);
                }}
                className={`px-5 py-2.5 rounded-full font-ui text-sm font-semibold border backdrop-blur-sm transition ${
                  locale === "bn" ? "font-bn" : ""
                } ${
                  active
                    ? "bg-[#2D1C14] text-[#EFE3CE] border-[#B88B4A]/70 shadow-sm"
                    : "bg-[#2D1C14]/56 text-[#EFE3CE] border-[#EFE3CE]/40 hover:bg-[#2D1C14]/78"
                }`}
              >
                {locale === "bn" ? OASIS_REGIONS_BN[item.id]?.name ?? item.name : item.name}
              </button>
            );
          })}
        </div>

        {/* Editorial Atlas Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-10 sm:pb-16">
          <div className="lg:col-span-7 bg-[#2D1C14]/82 backdrop-blur-md border border-[#E5C69A]/30 rounded-3xl p-7 sm:p-10 space-y-6 soft-oasis-shadow">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#B88B4A]/35">
              <div>
                <h3 className={`font-semibold text-3xl sm:text-4xl text-[#EFE3CE] ${locale === "bn" ? "font-bn" : "font-serif"}`}>
                  {locale === "bn" ? bnRegion?.name ?? region.name : region.name}
                </h3>
                <p className={`font-ui text-sm font-medium text-[#DC9B48] mt-1 ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? bnRegion?.subtitle ?? region.subtitle : region.subtitle}
                </p>
              </div>
              <span className="font-arabic text-3xl text-[#E5C69A]">
                {region.arabic}
              </span>
            </div>

            <p className={`text-lg font-medium text-[#EFE3CE]/92 leading-relaxed ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn" ? bnRegion?.story ?? region.story : region.story}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {region.signatureVarieties.map((name) => (
                <span
                  key={name}
                  className={`px-3 py-1 rounded-full font-ui text-xs font-semibold bg-[#B88B4A]/22 border border-[#B88B4A]/50 text-[#EFE3CE] ${
                    locale === "bn" ? "font-bn" : ""
                  }`}
                >
                  {locale === "bn" ? bnRegion?.varieties[name] ?? name : name}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5 bg-[#2D1C14]/76 backdrop-blur-md border border-[#E5C69A]/26 rounded-3xl p-7 sm:p-8 soft-oasis-shadow">
            <div className="flex items-start gap-3">
              <Compass className="w-5 h-5 text-[#DC9B48] shrink-0 mt-0.5" />
              <div>
                <div className={`font-ui text-xs font-semibold text-[#E5C69A] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? "অবস্থান ও উচ্চতা" : "Coordinates & Elevation"}
                </div>
                <div className={`font-ui text-sm font-medium text-[#EFE3CE] tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn"
                    ? `${toBnDigits(region.coordinates)} · ${bnRegion?.elevationNote ?? region.elevationNote}`
                    : `${region.coordinates} · ${region.elevationNote}`}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-4 border-t border-[#B88B4A]/28">
              <Mountain className="w-5 h-5 text-[#DC9B48] shrink-0 mt-0.5" />
              <div>
                <div className={`font-ui text-xs font-semibold text-[#E5C69A] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? "মাটির ধরন" : "Soil Geology"}
                </div>
                <div className={`font-ui text-sm font-medium text-[#EFE3CE] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? bnRegion?.soil ?? region.soil : region.soil}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-4 border-t border-[#B88B4A]/28">
              <Calendar className="w-5 h-5 text-[#DC9B48] shrink-0 mt-0.5" />
              <div>
                <div className={`font-ui text-xs font-semibold text-[#E5C69A] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? "সংগ্রহের মৌসুম ও উৎপাদন" : "Harvest Calendar & Yield"}
                </div>
                <div className={`font-ui text-sm font-medium text-[#EFE3CE] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? bnRegion?.harvestWindow ?? region.harvestWindow : region.harvestWindow}
                </div>
                <div className={`font-ui text-xs text-[#CDB99C] mt-0.5 tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? bnRegion?.annualYield ?? region.annualYield : region.annualYield}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
