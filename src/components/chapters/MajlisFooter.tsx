"use client";

import { useState } from "react";
import Link from "next/link";
import { Send, Check } from "lucide-react";
import type { Locale } from "@/components/SiteHeader";
import type { StoreSettings } from "@/lib/types";
import { ambientAudio } from "@/lib/ambientAudio";

interface MajlisFooterProps {
  locale: Locale;
  settings: StoreSettings;
}

export function MajlisFooter({ locale, settings }: MajlisFooterProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    ambientAudio.playTap(470);
    setSubmitted(true);
    setEmail("");
  };

  return (
    <footer className="bg-[#291B14] text-[#EFE3CE] surface-grain surface-grain-dark">
      <div className="sadu-trim" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-20 sm:py-24 relative z-10 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-baseline gap-3">
              <span
                className={`text-4xl sm:text-5xl text-[#EFE3CE] ${
                  /^[A-Za-z ]+$/.test(settings.brand_name) ? "font-display" : "font-serif font-bold"
                }`}
              >
                {settings.brand_name}
              </span>
              <span className="font-arabic text-2xl text-[#DC9B48]">
                كَرَم
              </span>
            </div>
            <p className="text-lg font-medium text-[#CDB99C] max-w-[46ch] leading-relaxed">
              {locale === "en"
                ? "Single-origin Arabian dates gathered for quiet mornings, sacred Iftar tables, and generous homes."
                : "পবিত্র ইফতার, সকালের সুস্থতা ও আতিথেয়তার জন্য বাছাইকৃত খাঁটি আরবীয় খেজুর।"}
            </p>
            <div className="pt-2">
              <a
                href="#collection"
                className="inline-flex items-center px-6 py-3 rounded-full bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48] font-ui text-sm font-semibold transition"
              >
                {locale === "en" ? "Explore the Collection" : "সংগ্রহ দেখুন"}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <h3
              className={
                locale === "bn"
                  ? "font-bn font-bold text-2xl sm:text-3xl text-[#EFE3CE]"
                  : "font-display text-2xl sm:text-3xl text-[#EFE3CE]"
              }
            >
              {locale === "bn" ? "পরবর্তী মৌসুমের খবর পান" : "Dispatches from the Next Harvest"}
            </h3>
            <p className={`font-ui text-sm font-medium text-[#CDB99C] ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn"
                ? "তাজা রুতাব ও মদিনার নতুন চালান এলে সবার আগে জানতে ইমেইল রাখুন।"
                : "Receive quiet seasonal notes when fresh Rutab and new Madinah lots arrive."}
            </p>

            {submitted ? (
              <div className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#B88B4A]/50 bg-[#36241B] font-ui text-sm text-[#EFE3CE] ${locale === "bn" ? "font-bn" : ""}`}>
                <Check className="w-4 h-4 text-[#DC9B48] shrink-0" />
                {locale === "bn"
                  ? "জাযাকাল্লাহু খাইরান — পরবর্তী মৌসুমের তালিকায় আপনার ইমেইল রাখা হয়েছে।"
                  : "JazakAllah Khair — your email has been noted for our next harvest dispatch."}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md">
                <label htmlFor="harvest-email" className="sr-only">
                  {locale === "bn" ? "ইমেইল ঠিকানা" : "Email address"}
                </label>
                <input
                  id="harvest-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={locale === "bn" ? "আপনার ইমেইল ঠিকানা..." : "you@example.com"}
                  className={`flex-1 rounded-full bg-[#36241B] border border-[#B88B4A]/45 px-5 py-3 font-ui text-sm text-[#EFE3CE] placeholder:text-[#CDB99C]/65 focus:outline-none focus:border-[#DC9B48] ${
                    locale === "bn" ? "font-bn" : ""
                  }`}
                />
                <button
                  type="submit"
                  className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-[#B88B4A] text-[#EFE3CE] hover:bg-[#B88B4A] hover:text-[#291B14] font-ui text-sm font-semibold transition shrink-0 ${
                    locale === "bn" ? "font-bn" : ""
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  {locale === "bn" ? "যুক্ত হোন" : "Join"}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className={`pt-8 border-t border-[#B88B4A]/30 flex flex-col gap-4 font-ui text-xs text-[#CDB99C] ${locale === "bn" ? "font-bn" : ""}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div>
                {settings.footer_copyright || `© ${new Date().getFullYear()} ${settings.brand_name}`} · {settings.footer_address}
              </div>
              {(settings.footer_phone || settings.footer_email || settings.facebook_page_url || settings.instagram_url) && (
                <div className="flex flex-wrap items-center gap-4 opacity-85">
                  {settings.footer_phone && <span>{settings.footer_phone}</span>}
                  {settings.footer_email && (
                    <a href={`mailto:${settings.footer_email}`} className="hover:underline hover:text-[#EFE3CE]">
                      {settings.footer_email}
                    </a>
                  )}
                  {settings.facebook_page_url && (
                    <a href={settings.facebook_page_url} target="_blank" rel="noreferrer" className="hover:underline hover:text-[#EFE3CE]">
                      Facebook
                    </a>
                  )}
                  {settings.instagram_url && (
                    <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="hover:underline hover:text-[#EFE3CE]">
                      Instagram
                    </a>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-5">
              <a href="#canopy" className="hover:text-[#EFE3CE] hover:underline">
                {locale === "bn" ? "খেজুর গাছ" : "Canopy"}
              </a>
              <a href="#anatomy" className="hover:text-[#EFE3CE] hover:underline">
                {locale === "bn" ? "৩ডি খেজুর" : "3D Dates"}
              </a>
              <a href="#collection" className="hover:text-[#EFE3CE] hover:underline">
                {locale === "bn" ? "সংগ্রহ" : "Collection"}
              </a>
              <Link href="/checkout" className="hover:text-[#EFE3CE] hover:underline">
                {locale === "bn" ? "চেকআউট" : "Checkout"}
              </Link>
              <Link href="/track-order" className="hover:text-[#EFE3CE] hover:underline">
                {locale === "bn" ? "অর্ডার ট্র্যাক" : "Track Order"}
              </Link>
              <Link href="/admin" className="hover:text-[#EFE3CE] hover:underline text-[#DC9B48]">
                {locale === "bn" ? "অ্যাডমিন" : "Admin"}
              </Link>
            </div>
          </div>
          <div className="opacity-75">
            {locale === "bn" ? "৩ডি খেজুর গাছ মডেল: " : "3D Date Palm: "}
            <a
              href="https://skfb.ly/oUSTv"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#EFE3CE]"
            >
              “Realistic HD Date palm (27/78)”
            </a>{" "}
            by PlantCatalog, licensed under{" "}
            <a
              href="http://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#EFE3CE]"
            >
              CC BY 4.0
            </a>{" "}
            (optimized via Draco &amp; WebP).
          </div>
        </div>
      </div>
    </footer>
  );
}
