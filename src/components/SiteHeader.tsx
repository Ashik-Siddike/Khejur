"use client";

import { useState, useEffect } from "react";
import { Sun, Moon, Volume2, VolumeX, ShoppingBag, Menu, X } from "lucide-react";
import { ambientAudio } from "@/lib/ambientAudio";

export type Locale = "en" | "bn";
export type Atmosphere = "dawn" | "maghrib";

interface SiteHeaderProps {
  brandName: string;
  atmosphere: Atmosphere;
  onToggleAtmosphere: () => void;
  locale: Locale;
  onToggleLocale: () => void;
  boxCount: number;
  onOpenBag: () => void;
}

const NAV_LINKS = [
  { href: "#ripening", en: "Ripening", bn: "পাকার ধাপ" },
  { href: "#anatomy", en: "3D Dates", bn: "৩ডি খেজুর" },
  { href: "#oasis", en: "Oasis", bn: "মরূদ্যান" },
  { href: "#iftar", en: "Iftar", bn: "ইফতার" },
  { href: "#collection", en: "Collection", bn: "সংগ্রহ" },
];

export function SiteHeader({
  brandName,
  atmosphere,
  onToggleAtmosphere,
  locale,
  onToggleLocale,
  boxCount,
  onOpenBag,
}: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSound = () => {
    const active = ambientAudio.toggle();
    setSoundOn(active);
  };

  const isDark = atmosphere === "maghrib";

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? isDark
            ? "bg-[#291B14]/92 border-b border-[#B88B4A]/30 backdrop-blur-md"
            : "bg-[#EDE3D0]/94 border-b border-[#B88B4A]/35 backdrop-blur-md"
          : isDark
          ? "bg-gradient-to-b from-[#291B14]/88 via-[#291B14]/55 to-transparent"
          : "bg-gradient-to-b from-[#EDE3D0]/92 via-[#EDE3D0]/65 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <a
          href="#canopy"
          onClick={() => ambientAudio.playTap(340)}
          className="flex items-baseline gap-2.5 group shrink-0"
          aria-label={`${brandName} Home`}
        >
          <span
            className={`text-2xl sm:text-[1.85rem] tracking-normal transition-colors ${
              /^[A-Za-z ]+$/.test(brandName) ? "font-display" : "font-serif font-bold"
            } ${
              isDark ? "text-[#EFE3CE]" : "text-[#2D1C14]"
            }`}
          >
            {brandName}
          </span>
          <span
            className={`hidden md:inline font-arabic text-base transition-colors ${
              isDark ? "text-[#DC9B48]" : "text-[#7C4227]"
            }`}
          >
            تَمْر
          </span>
        </a>

        {/* Primary desktop navigation */}
        <nav
          aria-label="Chapters"
          className={`hidden lg:flex items-center gap-7 font-ui text-sm font-medium ${
            isDark ? "text-[#CDB99C]" : "text-[#583F2F]"
          }`}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => ambientAudio.playTap(390)}
              className={`hover:underline transition-colors ${
                locale === "bn" ? "font-bn" : ""
              } ${isDark ? "hover:text-[#EFE3CE]" : "hover:text-[#2D1C14]"}`}
            >
              {locale === "en" ? link.en : link.bn}
            </a>
          ))}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Locale toggle EN / বাংলা */}
          <button
            type="button"
            onClick={() => {
              ambientAudio.playTap(440);
              onToggleLocale();
            }}
            aria-label="Switch language"
            className={`px-2.5 py-1.5 rounded-full border font-ui text-xs font-semibold transition ${
              isDark
                ? "border-[#B88B4A]/45 text-[#EFE3CE] hover:bg-[#3A271D]"
                : "border-[#8B6441]/40 text-[#2D1C14] hover:bg-[#DFCEB4]"
            }`}
          >
            {locale === "en" ? "বাংলা" : "EN"}
          </button>

          {/* Atmosphere toggle Dawn ↔ Maghrib */}
          <button
            type="button"
            onClick={() => {
              ambientAudio.playTap(360);
              onToggleAtmosphere();
            }}
            aria-label={
              locale === "bn"
                ? isDark
                  ? "সকালের আলোয় ফিরে যান"
                  : "মাগরিবের আবহে যান"
                : isDark
                ? "Switch to Dawn atmosphere"
                : "Switch to Maghrib atmosphere"
            }
            title={
              locale === "bn"
                ? isDark
                  ? "সকালের আলো"
                  : "মাগরিবের আবহ"
                : isDark
                ? "Dawn"
                : "Maghrib"
            }
            className={`p-2 rounded-full border transition ${
              isDark
                ? "border-[#DC9B48]/50 text-[#DC9B48] hover:bg-[#3A271D]"
                : "border-[#8B6441]/40 text-[#583F2F] hover:bg-[#DFCEB4]"
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Opt-in oasis breeze sound */}
          <button
            type="button"
            onClick={handleSound}
            aria-label={
              locale === "bn"
                ? soundOn
                  ? "মরূদ্যানের আবহ-শব্দ বন্ধ করুন"
                  : "মরূদ্যানের আবহ-শব্দ চালু করুন"
                : soundOn
                ? "Mute oasis ambience"
                : "Play oasis ambience"
            }
            title={
              locale === "bn"
                ? soundOn
                  ? "শব্দ চালু"
                  : "শব্দ বন্ধ"
                : soundOn
                ? "Sound On"
                : "Sound Off"
            }
            className={`p-2 rounded-full border transition ${
              soundOn
                ? "border-[#B88B4A] bg-[#B88B4A] text-[#291B14]"
                : isDark
                ? "border-[#B88B4A]/40 text-[#CDB99C] hover:bg-[#3A271D]"
                : "border-[#8B6441]/40 text-[#583F2F] hover:bg-[#DFCEB4]"
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Sample Iftar Box bag */}
          <button
            type="button"
            onClick={() => {
              ambientAudio.playTap(480);
              onOpenBag();
            }}
            aria-label={`Open Iftar box (${boxCount} items)`}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs font-semibold transition ${
              isDark
                ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2D3826]"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              {locale === "bn"
                ? String(boxCount).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d)
                : boxCount}
            </span>
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle chapter menu"
            className={`lg:hidden p-2 rounded-full border ${
              isDark
                ? "border-[#B88B4A]/40 text-[#EFE3CE]"
                : "border-[#8B6441]/40 text-[#2D1C14]"
            }`}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div
          className={`lg:hidden border-b px-5 py-4 flex flex-col gap-3 font-ui text-sm font-medium ${
            isDark
              ? "bg-[#291B14] border-[#B88B4A]/30 text-[#EFE3CE]"
              : "bg-[#EDE3D0] border-[#B88B4A]/35 text-[#2D1C14]"
          }`}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => {
                setMenuOpen(false);
                ambientAudio.playTap(390);
              }}
              className={`py-1 ${locale === "bn" ? "font-bn" : ""}`}
            >
              {locale === "en" ? link.en : link.bn}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
