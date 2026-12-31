"use client";

import { useEffect, useMemo, useRef } from "react";
import { Droplets, Flame, Shield } from "lucide-react";
import { RIPENING_STAGES } from "@/lib/datesData";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { RIPENING_BN, toBnDigits } from "@/lib/i18nBn";

const TOTAL_FRAMES = 64;

function frameSrc(idx: number): string {
  const num = String(Math.max(1, Math.min(TOTAL_FRAMES, idx + 1))).padStart(3, "0");
  return `/videos/ripening-frames/f_${num}.jpg`;
}

/**
 * Piecewise frame mapping matched directly to the real CapCut ripening time-lapse
 * timestamps so every botanical stage pill & description aligns frame-accurately!
 */
function dayToFrameIndex(day: number): number {
  const d = Math.max(1, Math.min(200, day));
  if (d <= 28) return ((d - 1) / 27) * 8;         // Hababouk: pearl bud (f_001..f_009)
  if (d <= 92) return 8 + ((d - 28) / 64) * 18;   // Kimri: apple-green (f_009..f_027)
  if (d <= 138) return 26 + ((d - 92) / 46) * 12; // Khalal: sun-gold (f_027..f_039)
  if (d <= 172) return 38 + ((d - 138) / 34) * 16;// Rutab: tip-softening (f_039..f_055)
  return 54 + ((d - 172) / 28) * (TOTAL_FRAMES - 1 - 54); // Tamr: mahogany (f_055..f_064)
}

interface RipeningChapterProps {
  ripenDay: number;
  onJumpToDay: (day: number) => void;
  atmosphere: Atmosphere;
  locale: Locale;
}

/**
 * 340svh sticky scroll-scrubbed real video frame-sequence theater!
 * Renders all 64 crisp 720×720 JPEG frames (only 910 KB total!) directly onto
 * an HTML5 Canvas with 0ms forward/backward seek latency across every browser.
 */
export function RipeningChapter({
  ripenDay,
  onJumpToDay,
  atmosphere,
  locale,
}: RipeningChapterProps) {
  const isDark = atmosphere === "maghrib";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(TOTAL_FRAMES).fill(null)
  );
  const targetFrameRef = useRef(dayToFrameIndex(ripenDay));
  const currentFrameRef = useRef(dayToFrameIndex(ripenDay));

  targetFrameRef.current = dayToFrameIndex(ripenDay);

  const activeStage = useMemo(() => {
    return (
      RIPENING_STAGES.find((s) => ripenDay >= s.dayStart && ripenDay <= s.dayEnd) ??
      RIPENING_STAGES[4]
    );
  }, [ripenDay]);

  const progressPct = Math.max(0, Math.min(100, ((ripenDay - 1) / 199) * 100));
  const isDetaching = ripenDay >= 180;

  // Priority preload: first frame + 4 stage anchors immediately, then all 64 smoothly
  useEffect(() => {
    let cancelled = false;
    const imgs = framesRef.current;

    const loadIndex = (i: number) => {
      if (imgs[i]) return;
      const img = new Image();
      img.decoding = "async";
      img.src = frameSrc(i);
      img.onload = () => {
        if (cancelled) return;
        imgs[i] = img;
      };
    };

    // Priority anchors first so every stage is instant even before full cache finishes
    [0, 15, 33, 45, 63].forEach(loadIndex);
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      loadIndex(i);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // Silky 60fps requestAnimationFrame scroll-scrub loop (zero stutter backward or forward!)
  useEffect(() => {
    let rafId = 0;
    let lastDrawn = -1;

    const drawNearestLoaded = (desiredIdx: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      const imgs = framesRef.current;

      let chosen = imgs[desiredIdx];
      if (!chosen) {
        // Fallback smoothly to closest loaded frame
        for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
          if (desiredIdx - offset >= 0 && imgs[desiredIdx - offset]) {
            chosen = imgs[desiredIdx - offset];
            break;
          }
          if (desiredIdx + offset < TOTAL_FRAMES && imgs[desiredIdx + offset]) {
            chosen = imgs[desiredIdx + offset];
            break;
          }
        }
      }
      if (!chosen) return false;
      ctx.drawImage(chosen, 0, 0, canvas.width, canvas.height);
      return true;
    };

    const tick = () => {
      const diff = targetFrameRef.current - currentFrameRef.current;
      if (Math.abs(diff) > 0.04) {
        currentFrameRef.current += diff * 0.24;
      } else {
        currentFrameRef.current = targetFrameRef.current;
      }

      const idx = Math.max(
        0,
        Math.min(TOTAL_FRAMES - 1, Math.round(currentFrameRef.current))
      );

      if (idx !== lastDrawn) {
        if (drawNearestLoaded(idx)) {
          lastDrawn = idx;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      id="ripening"
      className={`relative h-[340svh] w-full surface-grain transition-colors duration-700 ${
        isDark ? "surface-grain-dark bg-[#302017] text-[#EFE3CE]" : "bg-[#E6DAC4] text-[#2D1C14]"
      }`}
    >
      {/* Sticky full-viewport stage */}
      <div className="sticky top-0 min-h-[100svh] w-full flex items-center py-20 sm:py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto w-full px-6 sm:px-10 relative z-10 space-y-8 sm:space-y-10">
          {/* Heading + Arabic anchor */}
          <div className="max-w-3xl space-y-3">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  locale === "bn"
                    ? "font-bn font-bold text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.18]"
                    : "font-display text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.06]"
                }
              >
                {locale === "en" ? "Two Hundred Days of Sun" : "দুইশো দিনের রোদে পাকার গল্প"}
              </h2>
              <span
                className={`font-arabic text-2xl sm:text-3xl transition-colors duration-500 ${
                  isDark ? "text-[#DC9B48]" : "text-[#7C4227]"
                }`}
              >
                {activeStage.arabic}
              </span>
            </div>
            <p
              className={`text-base sm:text-lg max-w-[58ch] ${
                locale === "bn" ? "font-bn" : ""
              } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#583F2F]"}`}
            >
              {locale === "en"
                ? "Scroll smoothly to scrub through the living time-lapse—from spring pearl bud to sun-cured caramel."
                : "ধীরে স্ক্রল করে জীবন্ত টাইম-ল্যাপসে দেখুন—বসন্তের ছোট্ট কুঁড়ি কীভাবে ধীরে ধীরে পেকে মধুর ক্যারামেল খেজুরে রূপ নেয়।"}
            </p>
          </div>

          {/* Main stage grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Scroll-scrubbed real video canvas card */}
            <div className="lg:col-span-5 flex flex-col items-start gap-3">
              <div
                className={`relative w-full max-w-[440px] aspect-square rounded-3xl overflow-hidden border soft-oasis-shadow transition-colors duration-500 ${
                  isDark ? "border-[#B88B4A]/40 bg-[#241711]" : "border-[#8B6441]/30 bg-[#DFCEB4]"
                }`}
              >
                {/* Instant SSR poster behind canvas so first paint is never empty */}
                <img
                  src="/videos/ripening-frames/f_001.jpg"
                  alt="Date fruit ripening time-lapse"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover"
                />

                <canvas
                  ref={canvasRef}
                  width={720}
                  height={720}
                  role="img"
                  aria-label={`Date ripening time-lapse at ${activeStage.name} stage (Day ${ripenDay} of 200)`}
                  className="relative z-10 w-full h-full object-cover block"
                />

                {/* Subtle Maghrib warmth overlay when user toggles dark atmosphere */}
                {isDark && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, transparent 42%, rgba(36,22,15,0.48) 100%)",
                    }}
                  />
                )}

                {/* Live DOM landing target centered over the time-lapse date */}
                <div
                  id="ripening-date-target"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 w-10 h-10 -translate-x-1/2 -translate-y-1/2 z-20"
                />

                {/* Grounded stage pill inside bottom-left corner */}
                <div className="absolute bottom-4 left-4 right-4 z-30 flex items-center justify-between gap-2 font-ui text-xs font-semibold tabular-nums">
                  <span
                    className={`px-3.5 py-1.5 rounded-full shadow-sm transition-colors duration-500 ${
                      locale === "bn" ? "font-bn" : ""
                    }`}
                    style={{
                      backgroundColor:
                        activeStage.id === "hababouk"
                          ? "#E6DAC4"
                          : activeStage.skinHex,
                      color:
                        activeStage.id === "hababouk" ||
                        activeStage.id === "khalal"
                          ? "#2D1C14"
                          : "#EFE3CE",
                    }}
                  >
                    {locale === "bn"
                      ? `${RIPENING_BN[activeStage.id]?.name ?? activeStage.name} · দিন ${toBnDigits(ripenDay)}`
                      : `${activeStage.name} · Day ${ripenDay}`}
                  </span>

                  {isDetaching && (
                    <a
                      href="#anatomy"
                      className={`px-3 py-1.5 rounded-full bg-[#291B14]/88 text-[#EFE3CE] border border-[#B88B4A]/50 hover:bg-[#3C4A33] transition ${
                        locale === "bn" ? "font-bn" : ""
                      }`}
                    >
                      {locale === "en" ? "Explore 3D dates →" : "৩ডি খেজুর দেখুন →"}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Right column: Stage pills (scroll-jumpers), passive brass timeline, narrative, chemistry */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap gap-2">
                {RIPENING_STAGES.map((stage) => {
                  const active = stage.id === activeStage.id;
                  const midDay = Math.round((stage.dayStart + stage.dayEnd) / 2);
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => {
                        ambientAudio.playTap(340 + midDay * 0.7);
                        onJumpToDay(midDay);
                      }}
                      className={`px-4 py-2 rounded-full font-ui text-sm font-medium border transition ${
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
                      {locale === "bn" ? RIPENING_BN[stage.id]?.name ?? stage.name : stage.name}
                    </button>
                  );
                })}
              </div>

              {/* Passive scroll-linked brass timeline */}
              <div className="space-y-2">
                <div className="flex justify-between items-baseline gap-3 font-ui text-xs sm:text-sm font-medium tabular-nums">
                  <span>
                    {locale === "en" ? (
                      <>
                        <span className="hidden sm:inline">Scroll timeline · </span>
                        Pollination to Harvest
                      </>
                    ) : (
                      <>
                        <span className="hidden sm:inline">স্ক্রল টাইমলাইন · </span>
                        পরাগায়ন থেকে সংগ্রহ
                      </>
                    )}
                  </span>
                  <span className={`whitespace-nowrap shrink-0 ${locale === "bn" ? "font-bn" : ""}`}>
                    {locale === "bn"
                      ? `দিন ${toBnDigits(ripenDay)} / ২০০ (${toBnDigits(Math.round(progressPct))}%)`
                      : `Day ${ripenDay} / 200 (${Math.round(progressPct)}%)`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={ripenDay}
                  aria-valuemin={1}
                  aria-valuemax={200}
                  aria-label="Date ripening progress"
                  className={`h-[4px] w-full rounded-full overflow-hidden ${
                    isDark ? "bg-[#EFE3CE]/16" : "bg-[#2D1C14]/14"
                  }`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-150 ease-out"
                    style={{
                      width: `${progressPct}%`,
                      background:
                        "linear-gradient(90deg, #6D8A4E 0%, #D79A26 48%, #9F511F 76%, #4D2212 100%)",
                    }}
                  />
                </div>
              </div>

              {/* Narrative */}
              <div className="pt-4 border-t brass-rule space-y-2">
                <h3
                  className={`font-semibold text-2xl sm:text-3xl transition-all duration-300 ${
                    locale === "bn" ? "font-bn" : "font-serif"
                  }`}
                >
                  {locale === "bn"
                    ? `${RIPENING_BN[activeStage.id]?.name ?? activeStage.name} — ${RIPENING_BN[activeStage.id]?.tagline ?? activeStage.tagline}`
                    : `${activeStage.name} — ${activeStage.tagline}`}
                </h3>
                <p
                  className={`text-base sm:text-lg leading-relaxed max-w-[60ch] ${
                    locale === "bn" ? "font-bn" : ""
                  } ${isDark ? "text-[#CDB99C] font-medium" : "text-[#4D3627]"}`}
                >
                  {locale === "bn"
                    ? RIPENING_BN[activeStage.id]?.description ?? activeStage.description
                    : activeStage.description}
                </p>
              </div>

              {/* Chemistry bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-1">
                {[
                  { label: locale === "bn" ? "আর্দ্রতা" : "Moisture", value: activeStage.moisture, color: "#4C6A4A", Icon: Droplets },
                  { label: locale === "bn" ? "প্রাকৃতিক মিষ্টি" : "Natural Sugars", value: activeStage.sugars, color: "#C87B2D", Icon: Flame },
                  { label: locale === "bn" ? "ট্যানিন (কষ)" : "Tannins", value: activeStage.tannins, color: "#7C4227", Icon: Shield },
                ].map(({ label, value, color, Icon }) => (
                  <div key={label} className="space-y-1.5">
                    <div className={`flex items-center justify-between font-ui text-sm ${locale === "bn" ? "font-bn" : ""}`}>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Icon className="w-4 h-4 opacity-80" />
                        {label}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {locale === "bn" ? `${toBnDigits(value)}%` : `${value}%`}
                      </span>
                    </div>
                    <div
                      className={`h-2 rounded-full overflow-hidden ${
                        isDark ? "bg-[#EFE3CE]/12" : "bg-[#2D1C14]/12"
                      }`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${value}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
