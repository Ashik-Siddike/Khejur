"use client";

import { useState } from "react";
import { Gift, Check } from "lucide-react";
import type { GiftPresetRecord, ProductRecord } from "@/lib/types";
import type { Locale } from "@/components/SiteHeader";
import { ambientAudio } from "@/lib/ambientAudio";
import { formatBdt, getGiftText, getProductText, toBnDigits } from "@/lib/i18nBn";

interface GiftingChapterProps {
  brandName: string;
  locale: Locale;
  gifts: GiftPresetRecord[];
  products: ProductRecord[];
  onAddGiftBox: (preset: GiftPresetRecord, note: string) => void;
}

export function GiftingChapter({
  brandName,
  locale,
  gifts,
  products,
  onAddGiftBox,
}: GiftingChapterProps) {
  const [presetId, setPresetId] = useState(gifts[0]?.id ?? "tasting-flight");
  const [drawerOpen, setDrawerOpen] = useState(0.56);
  const [note, setNote] = useState("");
  const [addedFeedback, setAddedFeedback] = useState(false);

  const defaultNote =
    locale === "bn"
      ? "রমজান মোবারক — প্রতিটি ইফতারে শান্তি ও বরকত আসুক।"
      : "Ramadan Mubarak — may every Iftar bring peace, barakah, and sweetness.";
  const displayNote = note || defaultNote;

  const preset = gifts.find((p) => p.id === presetId) ?? gifts[0];
  const slotVarieties = (preset?.defaultIds ?? [])
    .map((id) => products.find((v) => v.id === id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  if (!preset) return null;
  const gtx = getGiftText(preset, locale);

  const handleAdd = () => {
    ambientAudio.playTap(520);
    onAddGiftBox(preset, displayNote);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <section
      id="gifting"
      className="relative py-24 sm:py-32 bg-[#4A3224] text-[#EFE3CE] overflow-hidden surface-grain surface-grain-dark"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Interactive Keepsake Drawer Box Preview */}
        <div className="lg:col-span-6 space-y-5">
          <div className="relative rounded-3xl border border-[#B88B4A]/35 bg-[#3A251A] p-8 sm:p-12 overflow-hidden min-h-[340px] flex flex-col justify-center">
            {/* Inner walnut-clay tray revealed when lid slides open */}
            <div className="relative mx-auto w-full max-w-md aspect-[16/10] rounded-xl border border-[#B88B4A]/45 bg-[#2A1910] p-4 flex flex-col justify-between soft-oasis-shadow overflow-hidden">
              <div className={`flex items-center justify-between font-ui text-xs text-[#DC9B48] ${locale === "bn" ? "font-bn" : ""}`}>
                <span>{gtx.name}</span>
                <span className="font-arabic text-base">هَدِيَّة</span>
              </div>

              {/* Nestled jewel-like date cavities OR full custom uploaded gift-box flat-lay photo */}
              {preset.imageUrl ? (
                <div className="relative flex-1 my-2 rounded-lg overflow-hidden border border-[#B88B4A]/35">
                  <img
                    src={preset.imageUrl}
                    alt={gtx.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div
                  className={`grid gap-2.5 my-2 flex-1 ${
                    slotVarieties.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
                  }`}
                >
                  {slotVarieties.map((v) => {
                    const vtx = getProductText(v, locale);
                    return (
                      <div
                        key={v.id}
                        className="rounded-lg border border-[#B88B4A]/25 bg-[#1F130D] flex flex-col items-center justify-center p-1.5 gap-1.5"
                      >
                        {v.imageUrl ? (
                          <img
                            src={v.imageUrl}
                            alt={vtx.name}
                            className="w-full h-11 sm:h-12 rounded-md object-cover border border-[#B88B4A]/30"
                          />
                        ) : (
                          <span
                            className="w-8 h-11 rounded-full border border-[#EFE3CE]/15"
                            style={{
                              background: `radial-gradient(circle at 35% 30%, ${v.highlightHex}, ${v.skinHex})`,
                            }}
                          />
                        )}
                        <span className={`font-ui text-[11px] font-medium text-[#EFE3CE] text-center leading-tight line-clamp-1 ${locale === "bn" ? "font-bn" : ""}`}>
                          {vtx.name.split(" ")[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className={`font-ui text-xs text-[#CDB99C] truncate ${locale === "bn" ? "font-bn" : "italic"}`}>
                “{displayNote}”
              </div>

              {/* Sliding desert-sand blind-embossed cotton sleeve */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-xl mashrabiya-lattice border border-[#B88B4A]/65 flex flex-col items-center justify-center p-6 text-center transition-transform duration-300 ease-out"
                style={{
                  backgroundColor: "#D5C1A3",
                  color: "#2D1C14",
                  transform: `translateX(${drawerOpen * 72}%)`,
                  boxShadow: "-14px 0 32px rgba(25, 14, 9, 0.45)",
                }}
              >
                <div className="w-full h-full border border-[#B88B4A]/65 rounded-lg flex flex-col items-start justify-center pl-6 gap-1.5 pr-4">
                  <span
                    className={`text-xl sm:text-2xl text-[#2D1C14] leading-tight max-w-[140px] ${
                      /^[A-Za-z ]+$/.test(brandName) ? "font-display" : "font-serif font-bold"
                    }`}
                  >
                    {brandName}
                  </span>
                  <span className="font-arabic text-base text-[#7C4227] pt-0.5">كَرَم</span>
                </div>
              </div>
            </div>

            <div className="mt-6 max-w-xs mx-auto w-full space-y-1.5">
              <div className={`flex justify-between font-ui text-xs font-semibold text-[#E5C69A] tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
                <label htmlFor="box-drawer-slider">
                  {locale === "bn" ? "বক্সের ঢাকনা স্লাইড করুন" : "Slide Keepsake Sleeve"}
                </label>
                <span>
                  {locale === "bn"
                    ? `${toBnDigits(Math.round(drawerOpen * 100))}% খোলা`
                    : `${Math.round(drawerOpen * 100)}% Open`}
                </span>
              </div>
              <input
                id="box-drawer-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(drawerOpen * 100)}
                onChange={(e) => setDrawerOpen(Number(e.target.value) / 100)}
                className="oasis-slider"
              />
            </div>
          </div>
        </div>

        {/* Right: Controls & Message */}
        <div className="lg:col-span-6 space-y-7">
          <div className="space-y-4">
            <div className="flex items-baseline gap-4 flex-wrap">
              <h2
                className={
                  locale === "bn"
                    ? "font-bn font-bold text-[clamp(2.1rem,4.1vw,3.5rem)] text-[#EFE3CE] leading-[1.18]"
                    : "font-display text-[clamp(2.4rem,4.4vw,3.9rem)] text-[#EFE3CE] leading-[1.08]"
                }
              >
                {locale === "en" ? "Vessels of Karam" : "উপহারের মর্যাদাপূর্ণ বক্স"}
              </h2>
              <span className="font-arabic text-2xl sm:text-3xl text-[#DC9B48]">
                كَرَم
              </span>
            </div>
            <p
              className={`text-lg font-medium text-[#E5D7BE] leading-relaxed ${
                locale === "bn" ? "font-bn" : ""
              }`}
            >
              {locale === "en"
                ? "Heavy desert-sand cotton boxes blind-embossed with geometric lattice relief, sealed beneath translucent glassine paper for Eid, family visits, and corporate gifting."
                : "ঈদ, রমজান বা প্রিয়জনের উপহারের জন্য তৈরি বালু-রঙা কটন বক্স—ভেতরে কাঁচের মতো স্বচ্ছ পেপারে সাজানো বাছাইকৃত খেজুর।"}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {gifts.map((p) => {
              const active = p.id === presetId;
              const ptx = getGiftText(p, locale);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    ambientAudio.playTap(390);
                    setPresetId(p.id);
                    setDrawerOpen(0.84);
                  }}
                  className={`px-4 py-2.5 rounded-full font-ui text-sm font-semibold border transition ${
                    locale === "bn" ? "font-bn" : ""
                  } ${
                    active
                      ? "bg-[#B88B4A] text-[#291B14] border-[#B88B4A]"
                      : "border-[#E5C69A]/40 text-[#EFE3CE] hover:border-[#DC9B48]"
                  }`}
                >
                  {ptx.name}
                </button>
              );
            })}
          </div>

          <p className={`font-ui text-sm text-[#CDB99C] ${locale === "bn" ? "font-bn" : ""}`}>{gtx.subtitle}</p>

          <div className="space-y-2">
            <label
              htmlFor="gift-note"
              className={`block font-ui text-xs font-semibold text-[#E5C69A] ${locale === "bn" ? "font-bn" : ""}`}
            >
              {locale === "bn"
                ? "হাতে লেখা শুভেচ্ছা বা দোয়ার কার্ড (বিনামূল্যে সংযুক্ত)"
                : "Handwritten greeting card note (included)"}
            </label>
            <textarea
              id="gift-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`w-full rounded-xl bg-[#2E1E15] border border-[#B88B4A]/40 px-4 py-3 text-base text-[#EFE3CE] placeholder:text-[#CDB99C]/60 focus:outline-none focus:border-[#DC9B48] ${
                locale === "bn" ? "font-bn" : "font-serif"
              }`}
              placeholder={
                locale === "bn"
                  ? "কার্ডে একটি দোয়া, শুভেচ্ছা বা প্রিয়জনের নাম লিখুন..."
                  : "Write a dua, warm wish, or name for the card..."
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#B88B4A]/35">
            <div className={`font-ui tabular-nums ${locale === "bn" ? "font-bn" : ""}`}>
              <div className="text-2xl font-bold text-[#EFE3CE]">
                {formatBdt(preset.samplePriceBdt, locale, true)}
              </div>
              <div className="text-xs text-[#CDB99C]">
                {locale === "bn"
                  ? "আনুমানিক মূল্য · কর্পোরেট ও বাল্ক গিফটিং পাওয়া যায়"
                  : "Sample estimate · Custom bulk gifting available"}
              </div>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48] font-ui text-sm font-semibold transition ${
                locale === "bn" ? "font-bn" : ""
              }`}
            >
              {addedFeedback ? <Check className="w-4 h-4" /> : <Gift className="w-4 h-4" />}
              {addedFeedback
                ? locale === "bn"
                  ? "বক্সে যুক্ত হয়েছে"
                  : "Added to Box"
                : locale === "bn"
                ? "উপহারের বক্স নিন"
                : "Reserve Keepsake Box"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
