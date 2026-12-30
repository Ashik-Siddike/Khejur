"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/components/SiteHeader";
import { CHAPTER_LABELS_BN } from "@/lib/i18nBn";

const CHAPTERS = [
  { id: "canopy", arabic: "٠١", label: "Dawn Canopy" },
  { id: "ripening", arabic: "٠٢", label: "200 Days" },
  { id: "anatomy", arabic: "٠٣", label: "3D Dates" },
  { id: "oasis", arabic: "٠٤", label: "Oasis" },
  { id: "heritage", arabic: "٠٥", label: "Heritage" },
  { id: "iftar", arabic: "٠٦", label: "Iftar" },
  { id: "collection", arabic: "٠٧", label: "Collection" },
  { id: "finder", arabic: "٠٨", label: "Pairing" },
  { id: "gifting", arabic: "٠٩", label: "Gifting" },
];

export function DayProgressRail({ locale }: { locale: Locale }) {
  const [activeId, setActiveId] = useState("canopy");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-42% 0px -42% 0px" }
    );

    CHAPTERS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <aside
      aria-label={locale === "bn" ? "অধ্যায়ের অগ্রগতি" : "Story progress"}
      className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-3 pointer-events-auto"
    >
      <div className="w-[1px] h-8 bg-[#B88B4A]/40 mr-[4px]" />
      {CHAPTERS.map((ch) => {
        const isActive = activeId === ch.id;
        const label = locale === "bn" ? CHAPTER_LABELS_BN[ch.id] ?? ch.label : ch.label;
        return (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            title={label}
            aria-label={locale === "bn" ? `${label} অধ্যায়ে যান` : `Jump to ${ch.label}`}
            className="group flex items-center gap-2"
          >
            <span
              className={`font-ui text-xs tracking-wide transition-opacity duration-200 px-2 py-0.5 rounded bg-[#2D1C14]/90 text-[#EFE3CE] opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap ${
                locale === "bn" ? "font-bn" : ""
              }`}
            >
              {label}
            </span>
            <span
              className={`block w-2.5 h-2.5 rotate-45 border transition-all duration-300 ${
                isActive
                  ? "bg-[#C87B2D] border-[#C87B2D] scale-115"
                  : "bg-transparent border-[#B88B4A]/70 group-hover:bg-[#B88B4A]/45"
              }`}
            />
          </a>
        );
      })}
      <div className="w-[1px] h-8 bg-[#B88B4A]/40 mr-[4px]" />
    </aside>
  );
}
