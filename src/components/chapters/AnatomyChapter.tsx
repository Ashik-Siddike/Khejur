"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Rotate3D, Play, Pause, MapPin } from "lucide-react";
import { CUTAWAY_SKINS, type DateSkinId } from "@/lib/datesData";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { CUTAWAY_SKINS_BN } from "@/lib/i18nBn";

const DateShowcaseScene = dynamic(
  () => import("@/components/three/DateShowcaseScene").then((m) => m.DateShowcaseScene),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border border-[#B88B4A]/50 border-t-[#B88B4A] animate-spin" />
      </div>
    ),
  }
);

const CYCLE_MS = 4800;
const TICK_MS = 60;

const CULTIVAR_FACTS: Record<
  DateSkinId,
  {
    taglineEn: string;
    taglineBn: string;
    textureEn: string;
    textureBn: string;
    stageEn: string;
    stageBn: string;
  }
> = {
  medjool: {
    taglineEn: "The King of Dates — plump, caramel-rich & pleated",
    taglineBn: "খেজুরের রাজা — বড়, রসালো ক্যারামেল ও ভাঁজপড়া গড়ন",
    textureEn: "Thick, syrupy & chewy",
    textureBn: "পুরু, রসালো ও চিবিয়ে খাওয়ার",
    stageEn: "Tamr",
    stageBn: "তামর",
  },
  ajwa: {
    taglineEn: "Revered Madinah harvest — matte-velvet with pale creases",
    taglineBn: "মদিনার মর্যাদাপূর্ণ খেজুর — কোমল কালচে ও সূক্ষ্ম সোনালি রেখা",
    textureEn: "Fine, soft & matte-velvet",
    textureBn: "মসৃণ, নরম ও মখমলে",
    stageEn: "Tamr",
    stageBn: "তামর",
  },
  sukkari: {
    taglineEn: "Al-Qassim golden nectar — translucent butterscotch folds",
    taglineBn: "আল-কাসিমের সোনালি মধু — মুখে গলে যাওয়া বাটারস্কচ স্বাদ",
    textureEn: "Meltingly tender",
    textureBn: "মুখে নিতেই গলে যাওয়া নরম",
    stageEn: "Rutab",
    stageBn: "রুতাব",
  },
  barhi: {
    taglineEn: "Fresh sun-gold Khalal — smooth, crisp & honey-snapped",
    taglineBn: "সতেজ সোনালি খালাল — মসৃণ খোসা ও নাশপাতির মতো মচমচে",
    textureEn: "Taut, crisp & juicy",
    textureBn: "টানটান, মচমচে ও সতেজ",
    stageEn: "Khalal",
    stageBn: "খালাল",
  },
};

interface AnatomyChapterProps {
  atmosphere: Atmosphere;
  locale: Locale;
}

export function AnatomyChapter({ atmosphere, locale }: AnatomyChapterProps) {
  const isDark = atmosphere === "maghrib";
  const isBn = locale === "bn";

  const [skinId, setSkinId] = useState<DateSkinId>("medjool");
  const [autoPlay, setAutoPlay] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const paused = !autoPlay || isHovering || isDragging;
  const activeSkin = CUTAWAY_SKINS.find((s) => s.id === skinId) ?? CUTAWAY_SKINS[0];
  const activeBn = CUTAWAY_SKINS_BN[activeSkin.id];
  const activeFact = CULTIVAR_FACTS[activeSkin.id];

  // Auto-cycle smoothly across Medjool -> Ajwa -> Sukkari -> Barhi Khalal (pauses on hover/drag!)
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + TICK_MS;
        if (next >= CYCLE_MS) {
          setSkinId((curr) => {
            const idx = CUTAWAY_SKINS.findIndex((s) => s.id === curr);
            return CUTAWAY_SKINS[(idx + 1) % CUTAWAY_SKINS.length].id;
          });
          return 0;
        }
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handleSelectSkin = (id: DateSkinId) => {
    ambientAudio.playTap(420);
    setSkinId(id);
    setElapsedMs(0);
  };

  const progressPct = Math.min(100, (elapsedMs / CYCLE_MS) * 100);

  return (
    <section
      id="anatomy"
      className={`relative py-24 sm:py-32 surface-grain transition-colors duration-700 ${
        isDark ? "surface-grain-dark bg-[#291B14] text-[#EFE3CE]" : "bg-[#DFCEB4] text-[#2D1C14]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 space-y-12">
        {/* Heading + Auto-Cycle Control */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  isBn
                    ? "font-bn font-bold text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.18]"
                    : "font-display text-[clamp(2.4rem,4.5vw,4rem)] leading-[1.08]"
                }
              >
                {isBn ? "চারটি রাজকীয় খেজুরের রূপ" : "Four Crown Cultivars"}
              </h2>
              <span
                className={`font-arabic text-2xl sm:text-3xl ${
                  isDark ? "text-[#DC9B48]" : "text-[#7C4227]"
                }`}
              >
                تَمْرُ الْوَاحَةِ
              </span>
            </div>
            <p
              className={`text-lg max-w-[58ch] ${isBn ? "font-bn" : ""} ${
                isDark ? "text-[#CDB99C] font-medium" : "text-[#4D3627]"
              }`}
            >
              {isBn
                ? "মাউস রাখলে কাচের বাটিটি আলতো করে নড়বে, ক্লিক করে ধরে ৩৬০° ঘোরান—কিংবা দেখুন কীভাবে মেদজুল, আজওয়া, সুক্কারি ও বারহি খেজুরভর্তি বাটিগুলো একে একে বদলে যায়।"
                : "Hover to tilt the glass bowl naturally, drag to spin 360°, or watch bowls brimming with Medjool, Ajwa, Sukkari, and Barhi Khalal cycle smoothly on stage."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              ambientAudio.playTap(380);
              setAutoPlay((v) => !v);
            }}
            className={`self-start lg:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full border font-ui text-xs font-semibold transition ${
              isBn ? "font-bn" : ""
            } ${
              isDark
                ? "border-[#B88B4A]/45 text-[#EFE3CE] hover:bg-[#3A271D]"
                : "border-[#8B6441]/45 text-[#2D1C14] hover:bg-[#EDE3D0]"
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoPlay
              ? isBn
                ? "অটো-পরিবর্তন চালু"
                : "Auto-cycling"
              : isBn
              ? "পজ করা আছে"
              : "Paused"}
          </button>
        </div>

        {/* Interactive 3D Stage (RIGHT on desktop) + Cultivar Switcher (LEFT on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* 3D Canvas Viewport — right side on desktop so the traveling date arcs left->right across sections */}
          <div className="order-1 lg:order-2 lg:col-span-7 space-y-4">
            <div
              onPointerEnter={() => setIsHovering(true)}
              onPointerLeave={() => {
                setIsHovering(false);
                setIsDragging(false);
              }}
              className={`relative w-full aspect-square sm:aspect-[16/11] rounded-3xl border overflow-hidden soft-oasis-shadow ${
                isDark ? "border-[#B88B4A]/30" : "border-[#8B6441]/25"
              }`}
              style={{
                background: isDark
                  ? "radial-gradient(ellipse 68% 62% at 50% 44%, #3D291C 0%, #241711 100%)"
                  : "radial-gradient(ellipse 68% 62% at 50% 44%, #EFE5D3 0%, #D5C1A1 100%)",
              }}
            >
              {/* Live DOM landing target centered right over the crystal glass bowl */}
              <div
                id="anatomy-date-target"
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[48%] w-12 h-12 -translate-x-1/2 -translate-y-1/2 z-20"
              />

              <DateShowcaseScene
                activeId={skinId}
                atmosphere={atmosphere}
                isHovering={isHovering || isDragging || !autoPlay}
                onDragChange={setIsDragging}
              />

              {/* Subtle interaction badge */}
              <div
                className={`pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-1.5 font-ui text-[11px] sm:text-xs font-medium px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm ${
                  isBn ? "font-bn" : ""
                } ${
                  isDark
                    ? "bg-[#291B14]/78 text-[#CDB99C]"
                    : "bg-[#EDE3D0]/84 text-[#583F2F]"
                }`}
              >
                <Rotate3D className="w-3.5 h-3.5 text-[#B88B4A]" />
                {isBn ? "হোভার ও ৩৬০° ড্র্যাগ করুন" : "Hover & drag 360°"}
              </div>

              {/* Active cultivar ripeness pill */}
              <div
                className={`pointer-events-none absolute top-3 right-3 sm:top-4 sm:right-4 font-ui text-[11px] sm:text-xs font-semibold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full backdrop-blur-sm ${
                  isBn ? "font-bn" : ""
                } ${
                  isDark
                    ? "bg-[#291B14]/78 text-[#DC9B48]"
                    : "bg-[#EDE3D0]/86 text-[#7C4227]"
                }`}
              >
                {isBn ? activeFact.stageBn : activeFact.stageEn}
              </div>

              {/* Active cultivar caption (desktop inside bottom-left) */}
              <div
                className={`hidden sm:block pointer-events-none absolute bottom-4 left-4 max-w-xs font-ui text-xs px-3.5 py-2.5 rounded-xl backdrop-blur-sm ${
                  isBn ? "font-bn" : ""
                } ${
                  isDark
                    ? "bg-[#291B14]/82 text-[#EFE3CE]"
                    : "bg-[#EDE3D0]/88 text-[#2D1C14]"
                }`}
              >
                <div className="font-semibold flex items-center gap-2 text-sm">
                  <span>{isBn ? activeBn?.name ?? activeSkin.name : activeSkin.name}</span>
                  <span className="font-arabic text-base text-[#B88B4A]">{activeSkin.arabic}</span>
                </div>
                <div className={`flex items-center gap-1 mt-0.5 ${isDark ? "text-[#CDB99C]" : "text-[#583F2F]"}`}>
                  <MapPin className="w-3 h-3 text-[#B88B4A] shrink-0" />
                  <span>{isBn ? activeBn?.origin ?? activeSkin.origin : activeSkin.origin}</span>
                </div>
              </div>
            </div>

            {/* Mobile cultivar caption cleanly outside 3D canvas */}
            <div
              className={`sm:hidden flex items-center justify-between px-3.5 py-2.5 rounded-xl font-ui text-xs border ${
                isBn ? "font-bn" : ""
              } ${
                isDark
                  ? "bg-[#291B14]/65 border-[#B88B4A]/25 text-[#EFE3CE]"
                  : "bg-[#EDE3D0]/78 border-[#8B6441]/25 text-[#2D1C14]"
              }`}
            >
              <span className="font-semibold">
                {isBn ? activeBn?.name ?? activeSkin.name : activeSkin.name} ·{" "}
                <span className="font-normal opacity-80">
                  {isBn ? activeBn?.origin ?? activeSkin.origin : activeSkin.origin}
                </span>
              </span>
              <span className="font-arabic text-sm text-[#B88B4A]">{activeSkin.arabic}</span>
            </div>
          </div>

          {/* Left column on desktop: Auto-cycling Cultivar Cards */}
          <div className="order-2 lg:order-1 lg:col-span-5 divide-y brass-rule border-t border-b brass-rule">
            {CUTAWAY_SKINS.map((skin) => {
              const selected = skin.id === skinId;
              const bn = CUTAWAY_SKINS_BN[skin.id];
              const fact = CULTIVAR_FACTS[skin.id];
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => handleSelectSkin(skin.id)}
                  className="w-full text-left py-5 px-2.5 transition group flex flex-col gap-1.5 relative"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-[#EFE3CE]/45 shadow-sm"
                        style={{ backgroundColor: skin.skinColor }}
                      />
                      <span
                        className={`font-semibold text-xl sm:text-2xl transition-colors ${
                          isBn ? "font-bn" : "font-serif"
                        } ${
                          selected
                            ? isDark
                              ? "text-[#DC9B48]"
                              : "text-[#7C4227]"
                            : isDark
                            ? "text-[#EFE3CE]"
                            : "text-[#2D1C14]"
                        }`}
                      >
                        {isBn ? bn?.name ?? skin.name : skin.name}
                      </span>
                      <span className="font-arabic text-base text-[#B88B4A]">
                        {skin.arabic}
                      </span>
                    </div>
                    <span
                      className={`font-ui text-xs font-medium opacity-75 ${
                        isBn ? "font-bn" : ""
                      }`}
                    >
                      {isBn ? fact.stageBn : fact.stageEn}
                    </span>
                  </div>

                  <div
                    className={`font-ui text-sm font-medium pl-6 ${
                      isBn ? "font-bn" : ""
                    } ${isDark ? "text-[#EFE3CE]/88" : "text-[#4D3627]"}`}
                  >
                    {isBn ? fact.taglineBn : fact.taglineEn}
                  </div>

                  {selected && (
                    <div className="pl-6 pt-1 space-y-2.5">
                      <p
                        className={`text-sm sm:text-base leading-relaxed ${
                          isBn ? "font-bn" : ""
                        } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#583F2F]"}`}
                      >
                        {isBn ? bn?.note ?? skin.note : skin.note}
                      </p>
                      <div
                        className={`font-ui text-xs opacity-80 ${isBn ? "font-bn" : ""}`}
                      >
                        {isBn ? `টেক্সচার: ${fact.textureBn}` : `Texture: ${fact.textureEn}`}
                      </div>
                      {/* Smooth live interval progress hairline */}
                      <div
                        className={`h-[2px] w-full rounded-full overflow-hidden ${
                          isDark ? "bg-[#EFE3CE]/14" : "bg-[#2D1C14]/12"
                        }`}
                      >
                        <div
                          className="h-full bg-[#B88B4A] transition-[width] duration-75 ease-linear"
                          style={{ width: `${paused ? 100 : progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
