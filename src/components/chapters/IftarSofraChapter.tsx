"use client";

import { useState, useEffect, useCallback } from "react";
import { Flame, Droplet, MapPin, LocateFixed, Clock } from "lucide-react";
import type { Locale } from "@/components/SiteHeader";
import type { SavedIftarLocation } from "@/components/IftarLocationPrompt";
import { toBnDigits } from "@/lib/i18nBn";

const IFTAR_SOFRA_IMAGE =
  "https://res.cloudinary.com/wwf3m9ze/image/upload/v1798642860/muslim-corner/editorial/iftar-sofra.jpg";

const CITY_PRESETS: Array<{ labelEn: string; labelBn: string; lat: number; lng: number; name: string }> = [
  { labelEn: "Dhaka", labelBn: "ঢাকা", lat: 23.8103, lng: 90.4125, name: "Dhaka, Bangladesh" },
  { labelEn: "Chattogram", labelBn: "চট্টগ্রাম", lat: 22.3569, lng: 91.7832, name: "Chattogram, Bangladesh" },
  { labelEn: "Sylhet", labelBn: "সিলেট", lat: 24.8949, lng: 91.8687, name: "Sylhet, Bangladesh" },
  { labelEn: "Makkah", labelBn: "মক্কা", lat: 21.3891, lng: 39.8579, name: "Makkah, Saudi Arabia" },
  { labelEn: "Madinah", labelBn: "মদিনা", lat: 24.5247, lng: 39.5692, name: "Madinah, Saudi Arabia" },
  { labelEn: "London", labelBn: "লন্ডন", lat: 51.5074, lng: -0.1278, name: "London, UK" },
  { labelEn: "New York", labelBn: "নিউ ইয়র্ক", lat: 40.7128, lng: -74.006, name: "New York, USA" },
];

interface IftarTimingData {
  cityName: string;
  timezone: string;
  methodName: string;
  hijriLabel: string;
  todayFajrFormatted: string;
  todayMaghribFormatted: string;
  todayMaghribUtcMs: number;
  tomorrowMaghribFormatted: string;
  tomorrowMaghribUtcMs: number;
}

interface IftarSofraChapterProps {
  locale: Locale;
  locationOverride?: SavedIftarLocation | null;
}

export function IftarSofraChapter({ locale, locationOverride }: IftarSofraChapterProps) {
  const isBn = locale === "bn";
  /** 0 = golden sunset glow, 1 = deep lantern-lit Maghrib stillness */
  const [dusk, setDusk] = useState(0.5);
  const [timing, setTiming] = useState<IftarTimingData | null>(null);
  const [loadingTime, setLoadingTime] = useState(false);
  const [timeErr, setTimeErr] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [activeLoc, setActiveLoc] = useState<SavedIftarLocation>({
    lat: 23.8103,
    lng: 90.4125,
    name: "Dhaka, Bangladesh",
    source: "preset",
  });
  const [showCities, setShowCities] = useState(false);

  // Restore saved location cleanly after mount (zero SSR mismatch)
  useEffect(() => {
    setNowMs(Date.now());
    try {
      const raw = window.localStorage.getItem("mc_iftar_location");
      if (raw) {
        const parsed = JSON.parse(raw) as SavedIftarLocation;
        if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
          setActiveLoc(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // React to top location prompt Allow click
  useEffect(() => {
    if (locationOverride) {
      setActiveLoc(locationOverride);
    }
  }, [locationOverride]);

  const fetchTimings = useCallback(async (loc: SavedIftarLocation) => {
    setLoadingTime(true);
    setTimeErr("");
    try {
      const q = new URLSearchParams({
        lat: String(loc.lat),
        lng: String(loc.lng),
      });
      if (loc.name) q.set("name", loc.name);
      const res = await fetch(`/api/iftar-time?${q.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setTiming(data);
      } else {
        setTimeErr(data.error || "Unable to fetch exact Iftar time.");
      }
    } catch {
      setTimeErr(isBn ? "ইফতারের সময় লোড করা যায়নি।" : "Could not load Iftar time.");
    } finally {
      setLoadingTime(false);
    }
  }, [isBn]);

  useEffect(() => {
    fetchTimings(activeLoc);
  }, [activeLoc, fetchTimings]);

  // Live 1-second countdown ticker
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleSelectCity = (preset: (typeof CITY_PRESETS)[number]) => {
    const loc: SavedIftarLocation = {
      lat: preset.lat,
      lng: preset.lng,
      name: preset.name,
      source: "preset",
    };
    setActiveLoc(loc);
    setShowCities(false);
    try {
      window.localStorage.setItem("mc_iftar_location", JSON.stringify(loc));
    } catch {
      // ignore
    }
  };

  const handleUseGps = () => {
    if (!("geolocation" in navigator)) return;
    setLoadingTime(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: SavedIftarLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: "gps",
        };
        setActiveLoc(loc);
        setShowCities(false);
        try {
          window.localStorage.setItem("mc_iftar_location", JSON.stringify(loc));
        } catch {
          // ignore
        }
      },
      () => {
        setLoadingTime(false);
        setTimeErr(
          isBn ? "লোকেশন অনুমতি পাওয়া যায়নি — নিচ থেকে শহর বেছে নিন।" : "GPS permission denied — choose a city."
        );
      },
      { timeout: 8000 }
    );
  };

  // Compute exact live countdown state
  let mode: "loading" | "today" | "now" | "tomorrow" = "loading";
  let targetFormatted = "";
  let hours = "00";
  let mins = "00";
  let secs = "00";

  if (timing && nowMs !== null) {
    const diffToday = timing.todayMaghribUtcMs - nowMs;
    const sinceToday = -diffToday;
    if (diffToday > 0) {
      mode = "today";
      targetFormatted = timing.todayMaghribFormatted;
      const totalSec = Math.floor(diffToday / 1000);
      hours = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      secs = String(totalSec % 60).padStart(2, "0");
    } else if (sinceToday <= 45 * 60 * 1000) {
      mode = "now";
      targetFormatted = timing.todayMaghribFormatted;
    } else {
      mode = "tomorrow";
      targetFormatted = timing.tomorrowMaghribFormatted;
      const diffTom = Math.max(0, timing.tomorrowMaghribUtcMs - nowMs);
      const totalSec = Math.floor(diffTom / 1000);
      hours = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      secs = String(totalSec % 60).padStart(2, "0");
    }
  }

  const lanternOpacity = 0.22 + dusk * 0.58;
  const twilightShade = Math.max(0, (dusk - 0.15) * 0.42);
  const sunsetWash = Math.max(0, (0.65 - dusk) * 0.28);

  const timeUnits = [
    { value: isBn ? toBnDigits(hours) : hours, label: isBn ? "ঘণ্টা" : "Hours" },
    { value: isBn ? toBnDigits(mins) : mins, label: isBn ? "মিনিট" : "Minutes" },
    { value: isBn ? toBnDigits(secs) : secs, label: isBn ? "সেকেন্ড" : "Seconds" },
  ];

  return (
    <section
      id="iftar"
      className="relative py-24 sm:py-32 text-[#EFE3CE] overflow-hidden surface-grain surface-grain-dark"
      style={{
        background: "linear-gradient(180deg, #291B14 0%, #342117 55%, #261812 100%)",
      }}
    >
      {/* Subtle amber lantern pool behind both the monumental timer and the table */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: lanternOpacity,
          background:
            "radial-gradient(ellipse 46% 36% at 70% 66%, rgba(220,155,72,0.32), transparent 72%), radial-gradient(ellipse 48% 24% at 38% 33%, rgba(220,155,72,0.20), transparent 74%)",
        }}
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 space-y-10 sm:space-y-14">
        {/* 1. Chapter Header + Location / City Controls */}
        <div className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3.5 max-w-2xl">
              <div className="flex items-baseline gap-4 flex-wrap">
                <h2
                  className={
                    isBn
                      ? "font-bn font-bold text-[clamp(2.1rem,4.2vw,3.5rem)] text-[#EFE3CE] leading-[1.18]"
                      : "font-display text-[clamp(2.4rem,4.5vw,4rem)] text-[#EFE3CE] leading-[1.08]"
                  }
                >
                  {isBn ? "মাগরিবের প্রথম ইফতার" : "The First Bite at Dusk"}
                </h2>
                <span className="font-arabic text-2xl sm:text-3xl text-[#DC9B48]">
                  إِفْطَار
                </span>
              </div>
              <p
                className={`text-base sm:text-lg font-medium text-[#CDB99C] leading-relaxed max-w-[58ch] ${
                  isBn ? "font-bn" : ""
                }`}
              >
                {isBn
                  ? "আজানের সুরে যখন চারপাশ শান্ত হয়ে আসে—নরম লিনেন দস্তরখান, মাটির পাত্রে শীতল পানি, পিতলের দাল্লাহ আর বেজোড় সংখ্যক মিষ্টি খেজুর।"
                  : "When the adhan softens the desert air, everything hurries to stillness. An unbleached linen cloth, cool clay water, hammered brass coffee, and an odd number of dates."}
              </p>
            </div>

            {/* Quiet Location & City Control Cluster */}
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#B88B4A]/35 bg-[#23150E]/65 font-ui text-xs font-semibold text-[#DC9B48] ${
                  isBn ? "font-bn" : ""
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[200px]">
                  {timing?.cityName || activeLoc.name || "Dhaka, Bangladesh"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleUseGps}
                title={isBn ? "আমার লোকেশন ব্যবহার করুন" : "Use my GPS location"}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#B88B4A]/45 font-ui text-xs font-medium text-[#EFE3CE] hover:bg-[#B88B4A]/20 transition ${
                  isBn ? "font-bn" : ""
                }`}
              >
                <LocateFixed className="w-3.5 h-3.5 text-[#DC9B48]" />
                <span>{isBn ? "GPS" : "GPS"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCities((v) => !v)}
                className={`px-3.5 py-2 rounded-full border font-ui text-xs font-medium transition ${
                  isBn ? "font-bn" : ""
                } ${
                  showCities
                    ? "border-[#DC9B48] bg-[#DC9B48]/20 text-[#EFE3CE]"
                    : "border-[#B88B4A]/45 text-[#CDB99C] hover:text-[#EFE3CE] hover:bg-[#B88B4A]/20"
                }`}
              >
                {isBn ? "শহর বদলান" : "Change city"}
              </button>
            </div>
          </div>

          {showCities && (
            <div className="flex flex-wrap lg:justify-end gap-2 pt-1">
              {CITY_PRESETS.map((c) => {
                const isSelected = activeLoc.name === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleSelectCity(c)}
                    className={`px-3.5 py-1.5 rounded-full border font-ui text-xs font-medium transition ${
                      isBn ? "font-bn" : ""
                    } ${
                      isSelected
                        ? "border-[#DC9B48] bg-[#DC9B48] text-[#291B14]"
                        : "border-[#B88B4A]/35 bg-[#23150E]/85 text-[#EFE3CE] hover:bg-[#B88B4A] hover:text-[#291B14]"
                    }`}
                  >
                    {isBn ? c.labelBn : c.labelEn}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Monumental Full-Width Ceremonial Iftar Countdown Band */}
        <div
          className="relative border-y border-[#B88B4A]/38 py-9 sm:py-12"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(35,21,14,0.48) 18%, rgba(35,21,14,0.62) 50%, rgba(35,21,14,0.48) 82%, transparent 100%)",
          }}
        >
          {/* Subtle top brass diamond seal */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -top-[4px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#DC9B48]/80"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#DC9B48]/80"
          />

          {timeErr ? (
            <div className="text-center py-4">
              <p className={`font-ui text-sm font-medium text-[#DC9B48] ${isBn ? "font-bn" : ""}`}>
                {timeErr}
              </p>
            </div>
          ) : mode === "now" ? (
            <div className="text-center space-y-2.5 py-2">
              <div
                className={`font-semibold text-[clamp(2rem,4.6vw,3.4rem)] text-[#DC9B48] leading-tight ${
                  isBn ? "font-bn" : "font-serif"
                }`}
                style={{ textShadow: "0 8px 34px rgba(220,155,72,0.28)" }}
              >
                {isBn ? "ইফতারের সময় হয়েছে — বিসমিল্লাহ!" : "Iftar Time Has Arrived"}
              </div>
              <div className={`font-ui text-sm text-[#CDB99C] ${isBn ? "font-bn" : ""}`}>
                {isBn
                  ? `মাগরিব: ${toBnDigits(targetFormatted)} · আল্লাহ আমাদের রোজা কবুল করুন`
                  : `Maghrib at ${targetFormatted} · May your fast be accepted`}
              </div>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:gap-12">
              {/* Giant Sculpted Countdown Digits */}
              <div className="flex-1 flex flex-col items-center lg:items-start gap-4">
                <div
                  className={`flex items-center gap-2 font-ui text-xs sm:text-sm font-medium text-[#CDB99C] tracking-wide ${
                    isBn ? "font-bn tracking-normal" : "uppercase"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 text-[#DC9B48]" />
                  <span>
                    {mode === "tomorrow"
                      ? isBn
                        ? "আগামীকালের ইফতারের বাকি"
                        : "Until tomorrow's Iftar"
                      : isBn
                      ? "আজকের ইফতারের বাকি"
                      : "Until today's Iftar"}
                  </span>
                </div>

                {loadingTime && !timing ? (
                  <div
                    className={`py-4 font-ui text-base text-[#CDB99C]/80 ${
                      isBn ? "font-bn" : ""
                    }`}
                  >
                    {isBn ? "সঠিক সময় আনা হচ্ছে..." : "Calculating exact Iftar time..."}
                  </div>
                ) : (
                  <div
                    className="flex items-start justify-center lg:justify-start gap-3 sm:gap-6 md:gap-8"
                    aria-live="polite"
                    role="timer"
                  >
                    {timeUnits.map((unit, idx) => (
                      <div key={unit.label} className="flex items-start gap-3 sm:gap-6 md:gap-8">
                        <div className="flex flex-col items-center gap-2 sm:gap-2.5 min-w-[3.2rem] sm:min-w-[5.8rem] md:min-w-[6.8rem]">
                          <span
                            className={`font-medium leading-[0.95] text-[#EFE3CE] tabular-nums tracking-tight ${
                              isBn
                                ? "font-bn text-[clamp(2.85rem,11vw,5.4rem)]"
                                : "font-serif text-[clamp(3.15rem,11.5vw,6.25rem)]"
                            }`}
                            style={{ textShadow: "0 10px 36px rgba(220,155,72,0.20)" }}
                          >
                            {unit.value}
                          </span>
                          <span
                            className={`font-ui text-[11px] sm:text-xs font-medium text-[#CDB99C] ${
                              isBn ? "font-bn text-xs" : "uppercase tracking-[0.2em]"
                            }`}
                          >
                            {unit.label}
                          </span>
                        </div>
                        {idx < 2 && (
                          <span
                            aria-hidden="true"
                            className="font-serif text-[clamp(2.1rem,7.2vw,4.3rem)] leading-[0.98] text-[#DC9B48]/75 select-none pt-0.5"
                          >
                            :
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Companion Ledger: Maghrib / Hijri / Fajr */}
              <div className="lg:pl-12 lg:border-l border-t lg:border-t-0 border-[#B88B4A]/32 pt-6 lg:pt-0 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 lg:gap-5 text-left lg:text-right min-w-0 lg:min-w-[230px]">
                {targetFormatted && (
                  <div className={`space-y-0.5 ${isBn ? "font-bn" : ""}`}>
                    <div
                      className={`font-ui text-xs font-medium text-[#CDB99C] ${
                        isBn ? "font-bn" : "uppercase tracking-[0.14em]"
                      }`}
                    >
                      {isBn ? "মাগরিব / ইফতার" : "Maghrib / Iftar"}
                    </div>
                    <div
                      className={`text-2xl sm:text-3xl font-semibold text-[#DC9B48] tabular-nums leading-tight ${
                        isBn ? "font-bn" : "font-serif"
                      }`}
                    >
                      {isBn ? toBnDigits(targetFormatted) : targetFormatted}
                    </div>
                  </div>
                )}

                {timing && (
                  <div
                    className={`space-y-1 text-right font-ui text-xs sm:text-sm text-[#CDB99C] tabular-nums ${
                      isBn ? "font-bn" : ""
                    }`}
                  >
                    <div className="font-medium text-[#EFE3CE]/90">{timing.hijriLabel}</div>
                    <div>
                      {isBn
                        ? `সাহরি / ফজর: ${toBnDigits(timing.todayFajrFormatted)}`
                        : `Fajr · ${timing.todayFajrFormatted}`}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3. Balanced Split: Sunnah Sequence + Dusk Slider (Left) | Iftar Sofra Photo (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 space-y-8">
            {/* Sunnah breaking-fast sequence */}
            <div className="border-t border-[#B88B4A]/35 divide-y divide-[#B88B4A]/22">
              {[
                {
                  step: isBn ? "প্রথমে" : "First",
                  title: isBn ? "তাজা পাকা খেজুর (রুতাব)" : "Fresh Dates (Rutab)",
                  detail: isBn
                    ? "নরম ও মধুর—সারাদিন রোজার পর পাকস্থলীর জন্য অত্যন্ত কোমল।"
                    : "Soft, honeyed, gentle on a resting stomach.",
                  Icon: Flame,
                },
                {
                  step: isBn ? "না থাকলে" : "If none",
                  title: isBn ? "শুকনা খেজুর (তামর)" : "Sun-Cured Dates (Tamr)",
                  detail: isBn
                    ? "প্রাকৃতিক ক্যারামেল শক্তি ও পটাশিয়ামে ভরপুর।"
                    : "Naturally preserved caramel energy & potassium.",
                  Icon: Flame,
                },
                {
                  step: isBn ? "তারপর" : "Then",
                  title: isBn ? "নির্মল শীতল পানি" : "Pure Cool Water",
                  detail: isBn
                    ? "মাগরিবের নামাজের আগেই শরীরকে সতেজ ও প্রশান্ত করে।"
                    : "Restores hydration before Maghrib prayer.",
                  Icon: Droplet,
                },
              ].map((item) => (
                <div key={item.step} className="py-4 sm:py-5 flex items-start gap-4">
                  <span
                    className={`font-ui text-xs font-semibold text-[#DC9B48] w-16 shrink-0 pt-1 ${
                      isBn ? "font-bn" : ""
                    }`}
                  >
                    {item.step}
                  </span>
                  <div className="space-y-0.5">
                    <div
                      className={`font-semibold text-lg sm:text-xl text-[#EFE3CE] ${
                        isBn ? "font-bn" : "font-serif"
                      }`}
                    >
                      {item.title}
                    </div>
                    <p
                      className={`font-ui text-xs sm:text-sm font-medium text-[#CDB99C] ${
                        isBn ? "font-bn" : ""
                      }`}
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Dusk to Lantern slider */}
            <div className="space-y-2.5">
              <div
                className={`flex justify-between font-ui text-xs font-semibold text-[#E5C69A] ${
                  isBn ? "font-bn" : ""
                }`}
              >
                <label htmlFor="dusk-slider">
                  {isBn ? "সোনালি গোধূলি" : "Golden Sunset"}
                </label>
                <label htmlFor="dusk-slider">
                  {isBn ? "ফানুসের রাত" : "Lantern Night"}
                </label>
              </div>
              <input
                id="dusk-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(dusk * 100)}
                onChange={(e) => setDusk(Number(e.target.value) / 100)}
                className="oasis-slider"
              />
            </div>
          </div>

          {/* Photorealistic Maghrib Iftar Sofra Photograph with interactive dusk lighting */}
          <div className="lg:col-span-7">
            <div className="relative rounded-3xl overflow-hidden border border-[#B88B4A]/35 soft-oasis-shadow bg-[#241610] aspect-[3/2]">
              <img
                src={IFTAR_SOFRA_IMAGE}
                alt="Traditional Arabian Maghrib Iftar table setting by an arched mashrabiya window with brass dallah, finjan cup, glowing fanous lantern, clay water pitcher, and terracotta bowl brimming with dates"
                className="w-full h-full object-cover transition-transform duration-700"
                style={{
                  filter: `brightness(${(1.06 - dusk * 0.24).toFixed(2)}) saturate(${(
                    1.04 +
                    dusk * 0.08
                  ).toFixed(2)})`,
                }}
              />

              {/* Interactive Golden Sunset warmth wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: sunsetWash,
                  background:
                    "linear-gradient(125deg, rgba(242,188,108,0.65) 0%, rgba(196,125,62,0.18) 48%, transparent 78%)",
                  mixBlendMode: "soft-light",
                }}
              />

              {/* Interactive Lantern Night shadow vignette keeping fanous glowing */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: twilightShade,
                  background:
                    "radial-gradient(ellipse 38% 42% at 86% 42%, transparent 0%, rgba(30,18,12,0.72) 72%)",
                }}
              />

              {/* Subtle bottom warm glow pulse over the brass fanous */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: 0.14 + dusk * 0.36,
                  background:
                    "radial-gradient(circle at 86% 44%, rgba(246,195,98,0.58) 0%, transparent 28%)",
                  mixBlendMode: "screen",
                }}
              />

              {/* Live DOM landing target dead-center over the photographed terracotta bowl of dates */}
              <div
                id="iftar-date-bowl"
                aria-hidden="true"
                className="pointer-events-none absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2"
                style={{ left: "50%", top: "67%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
