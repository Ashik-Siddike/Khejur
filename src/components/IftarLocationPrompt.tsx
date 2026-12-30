"use client";

import { useState, useEffect } from "react";
import { LocateFixed, X } from "lucide-react";
import type { Atmosphere, Locale } from "@/components/SiteHeader";

export interface SavedIftarLocation {
  lat: number;
  lng: number;
  name?: string;
  source: "gps" | "preset";
}

interface IftarLocationPromptProps {
  atmosphere: Atmosphere;
  locale: Locale;
  hasAnnouncement: boolean;
  onAllowLocation: (loc: SavedIftarLocation) => void;
}

export function IftarLocationPrompt({
  atmosphere,
  locale,
  hasAnnouncement,
  onAllowLocation,
}: IftarLocationPromptProps) {
  const isBn = locale === "bn";
  const isDark = atmosphere === "maghrib";
  const [visible, setVisible] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    try {
      const dismissed = window.localStorage.getItem("mc_iftar_prompt_dismissed");
      const saved = window.localStorage.getItem("mc_iftar_location");
      if (!dismissed && !saved && "geolocation" in navigator) {
        const t = window.setTimeout(() => setVisible(true), 1200);
        return () => window.clearTimeout(t);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem("mc_iftar_prompt_dismissed", "1");
    } catch {
      // ignore
    }
  };

  const handleAllow = () => {
    if (!("geolocation" in navigator)) {
      setErrorMsg(isBn ? "আপনার ব্রাউজার লোকেশন সাপোর্ট করে না।" : "Geolocation is not supported in this browser.");
      return;
    }
    setRequesting(true);
    setErrorMsg("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: SavedIftarLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: "gps",
        };
        try {
          window.localStorage.setItem("mc_iftar_location", JSON.stringify(loc));
        } catch {
          // ignore
        }
        onAllowLocation(loc);
        setRequesting(false);
        setVisible(false);
      },
      () => {
        setRequesting(false);
        setErrorMsg(
          isBn
            ? "লোকেশন অনুমতি পাওয়া যায়নি — নিচের ইফতার সেকশন থেকে শহর বেছে নিতে পারবেন।"
            : "Location permission denied — you can pick any city inside the Iftar section."
        );
        window.setTimeout(() => setVisible(false), 3200);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  };

  if (!visible) return null;

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-40 px-3 w-full max-w-xl transition-all duration-500 ${
        hasAnnouncement ? "top-[6.4rem] sm:top-[7.2rem]" : "top-[4.5rem] sm:top-[5.4rem]"
      }`}
    >
      <div
        role="region"
        aria-label={isBn ? "ইফতারের সময় লোকেশন অনুমতি" : "Iftar time location prompt"}
        className={`rounded-2xl border px-3.5 sm:px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 soft-oasis-shadow backdrop-blur-md font-ui text-xs ${
          isDark
            ? "bg-[#2C1D15]/94 border-[#B88B4A]/50 text-[#EFE3CE]"
            : "bg-[#EDE3D0]/95 border-[#8B6441]/40 text-[#2D1C14]"
        }`}
      >
        <div className={`flex items-center gap-2.5 min-w-0 ${isBn ? "font-bn" : ""}`}>
          <span className="w-7 h-7 rounded-full bg-[#B88B4A]/22 border border-[#B88B4A]/45 flex items-center justify-center shrink-0">
            <LocateFixed className="w-3.5 h-3.5 text-[#C87B2D]" />
          </span>
          <span className="leading-snug font-medium">
            {errorMsg ||
              (isBn
                ? "আপনার এলাকার সঠিক ইফতারের সময় জানতে লোকেশন অনুমতি দিন"
                : "For exact local Iftar time, allow your location")}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <button
            type="button"
            disabled={requesting}
            onClick={handleAllow}
            className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap transition ${
              isBn ? "font-bn" : ""
            } ${
              isDark
                ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
            }`}
          >
            {requesting
              ? isBn
                ? "খুঁজছি..."
                : "Locating..."
              : isBn
              ? "লোকেশন দিন"
              : "Allow Location"}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isBn ? "বন্ধ করুন" : "Dismiss location prompt"}
            className="p-1.5 rounded-full hover:bg-[#B88B4A]/20 opacity-75 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
