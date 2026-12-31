"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { SiteHeader, type Atmosphere, type Locale } from "@/components/SiteHeader";
import { DayProgressRail } from "@/components/DayProgressRail";
import { HeroPalmChapter } from "@/components/chapters/HeroPalmChapter";
import { RipeningChapter } from "@/components/chapters/RipeningChapter";
import { AnatomyChapter } from "@/components/chapters/AnatomyChapter";
import { OasisTerroirChapter } from "@/components/chapters/OasisTerroirChapter";
import { HeritageChapter } from "@/components/chapters/HeritageChapter";
import { IftarSofraChapter } from "@/components/chapters/IftarSofraChapter";
import { CollectionChapter } from "@/components/chapters/CollectionChapter";
import { PairingFinderChapter } from "@/components/chapters/PairingFinderChapter";
import { GiftingChapter } from "@/components/chapters/GiftingChapter";
import { MajlisFooter } from "@/components/chapters/MajlisFooter";
import { IftarBoxDrawer } from "@/components/IftarBoxDrawer";
import { WhatsAppFloatingWidget } from "@/components/WhatsAppFloatingWidget";
import { IftarLocationPrompt, type SavedIftarLocation } from "@/components/IftarLocationPrompt";
import {
  loadCartFromStorage,
  saveCartToStorage,
  type CartItem,
} from "@/lib/cartStorage";
import { getGiftText, getProductText, getSavedLocale, saveLocale, toBnDigits } from "@/lib/i18nBn";
import {
  DEFAULT_SECTION_VISIBILITY,
  type GiftPresetRecord,
  type ProductRecord,
  type ProductVariantRecord,
  type StorefrontPayload,
} from "@/lib/types";

export interface SectionAnchorState {
  x: number;
  y: number;
  cy: number;
  top: number;
  bottom: number;
}

export interface ChapterAnchorsRef {
  ripening: SectionAnchorState;
  anatomy: SectionAnchorState;
  oasis: SectionAnchorState;
  heritage: SectionAnchorState;
}

const CinematicOasisCanvas = dynamic(
  () =>
    import("@/components/three/CinematicOasisCanvas").then(
      (m) => m.CinematicOasisCanvas
    ),
  { ssr: false }
);

function getStageLabel(hp: number, locale: Locale): string {
  if (hp < 0.24) return locale === "en" ? "Approaching the unripe bunch" : "কাঁচা খেজুরের কাদির কাছে যাচ্ছি";
  if (hp < 0.44) return locale === "en" ? "Turning sun-gold on the bunch" : "খেজুরগুলো সোনালি হচ্ছে";
  if (hp < 0.56) return locale === "en" ? "Ripening to sweet Tamr" : "পেকে মিষ্টি তামর হচ্ছে";
  if (hp < 0.94) return locale === "en" ? "Falling gently past the trunk" : "গাছ বেয়ে ধীরে নিচে ঝরে পড়ছে";
  return locale === "en" ? "Arriving at full size" : "পূর্ণ আকারে পৌঁছে গেছে";
}

interface MuslimCornerExperienceProps {
  storefront: StorefrontPayload;
}

export function MuslimCornerExperience({ storefront }: MuslimCornerExperienceProps) {
  const { categories, products, gifts, regions, settings } = storefront;
  const vis = settings.section_visibility ?? DEFAULT_SECTION_VISIBILITY;
  const showFloatingDate = settings.show_floating_date !== false;

  const [atmosphere, setAtmosphere] = useState<Atmosphere>("dawn");
  const [locale, setLocale] = useState<Locale>("en");
  const [ripenDay, setRipenDay] = useState(146);
  const [heroProgressHud, setHeroProgressHud] = useState(0);
  const [bagOpen, setBagOpen] = useState(false);
  const [boxItems, setBoxItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [isMobileLayout, setIsMobileLayout] = useState(false);
  const [iftarLocationOverride, setIftarLocationOverride] = useState<SavedIftarLocation | null>(null);

  // High-frequency scroll refs read directly inside R3F useFrame (60fps, zero React thrash!)
  const heroProgressRef = useRef(0);
  const pageProgressRef = useRef(0);
  const anchorsRef = useRef<ChapterAnchorsRef>({
    ripening: { x: -0.46, y: -0.05, cy: 9999, top: 9999, bottom: 9999 },
    anatomy: { x: 0.34, y: -0.08, cy: 9999, top: 9999, bottom: 9999 },
    oasis: { x: 0.44, y: 0.4, cy: 9999, top: 9999, bottom: 9999 },
    heritage: { x: 0.0, y: 0.0, cy: 9999, top: 9999, bottom: 9999 },
  });
  const iftarProgressRef = useRef(0);
  const iftarActiveRef = useRef(false);
  const iftarPastRef = useRef(false);
  const iftarBowlNdcRef = useRef({ x: 0.44, y: -0.18 });

  useEffect(() => {
    document.documentElement.setAttribute("data-atmosphere", atmosphere);
  }, [atmosphere]);

  // Hydrate persistent cart & saved language cleanly after mount
  useEffect(() => {
    setBoxItems(loadCartFromStorage());
    const savedLoc = getSavedLocale();
    setLocale(savedLoc);
    document.documentElement.lang = savedLoc;
    setCartLoaded(true);

    // Anonymous daily pageview ping (once per session)
    try {
      if (!window.sessionStorage.getItem("mc_pv_sent")) {
        window.sessionStorage.setItem("mc_pv_sent", "1");
        fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ metric: "page_views" }),
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (cartLoaded) saveCartToStorage(boxItems);
  }, [boxItems, cartLoaded]);

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      const canopy = document.getElementById("canopy");
      const ripening = document.getElementById("ripening");
      const ripeningTarget = document.getElementById("ripening-date-target");
      const anatomy = document.getElementById("anatomy");
      const anatomyTarget = document.getElementById("anatomy-date-target");
      const oasis = document.getElementById("oasis");
      const oasisTarget = document.getElementById("oasis-date-target");
      const heritage = document.getElementById("heritage");
      const scrollY = window.scrollY;
      const vh = Math.max(1, window.innerHeight);
      const vw = Math.max(1, window.innerWidth);
      setIsMobileLayout(vw < 1024);

      const writeAnchor = (
        slot: SectionAnchorState,
        sectionEl: HTMLElement | null,
        targetEl: HTMLElement | null
      ) => {
        if (!sectionEl) return;
        const sRect = sectionEl.getBoundingClientRect();
        slot.top = sRect.top;
        slot.bottom = sRect.bottom;
        const tRect = (targetEl ?? sectionEl).getBoundingClientRect();
        const cx = tRect.left + tRect.width * 0.5;
        const cy = tRect.top + tRect.height * 0.5;
        slot.cy = cy;
        slot.x = (cx - vw * 0.5) / (vw * 0.5);
        slot.y = -((cy - vh * 0.5) / (vh * 0.5));
      };

      if (canopy) {
        const scrollable = Math.max(1, canopy.offsetHeight - vh);
        const hp = Math.max(0, Math.min(1, scrollY / scrollable));
        heroProgressRef.current = hp;
        // Always flush exact 0/1 boundaries so hero left-mask never gets stuck at 0.985!
        setHeroProgressHud((prev) =>
          Math.abs(prev - hp) > 0.012 ||
          (hp <= 0.001 && prev !== 0) ||
          (hp >= 0.995 && prev !== 1)
            ? hp
            : prev
        );
      }

      if (ripening) {
        const startY = ripening.offsetTop;
        const scrollable = Math.max(1, ripening.offsetHeight - vh);
        const rp = Math.max(0, Math.min(1, (scrollY - startY) / scrollable));
        const mappedDay = Math.round(1 + rp * 199);
        setRipenDay((prev) => (prev !== mappedDay ? mappedDay : prev));
      }

      writeAnchor(anchorsRef.current.ripening, ripening, ripeningTarget);
      writeAnchor(anchorsRef.current.anatomy, anatomy, anatomyTarget);
      writeAnchor(anchorsRef.current.oasis, oasis, oasisTarget);
      writeAnchor(anchorsRef.current.heritage, heritage, null);

      const maxDocScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      pageProgressRef.current = Math.max(0, Math.min(1, scrollY / maxDocScroll));

      const iftar = document.getElementById("iftar");
      const bowl = document.getElementById("iftar-date-bowl");
      if (bowl) {
        const b = bowl.getBoundingClientRect();
        const cx = b.left + b.width * 0.5;
        const cy = b.top + b.height * 0.5;
        iftarBowlNdcRef.current.x = (cx - vw * 0.5) / (vw * 0.5);
        iftarBowlNdcRef.current.y = -((cy - vh * 0.5) / (vh * 0.5));

        // Drive landing directly from the bowl's OWN viewport position so tall timer/layout changes never hide the date early!
        const bowlEnterY = vh * 1.12;
        const bowlLandY = vh * 0.5;
        const ip = Math.max(
          0,
          Math.min(1, (bowlEnterY - cy) / Math.max(1, bowlEnterY - bowlLandY))
        );
        iftarProgressRef.current = ip;
        iftarPastRef.current = cy < vh * 0.14;
        iftarActiveRef.current = cy <= bowlEnterY && cy >= vh * 0.14;
      } else if (iftar) {
        const rect = iftar.getBoundingClientRect();
        const enterY = vh * 0.88;
        const landY = vh * 0.2;
        const ip = Math.max(0, Math.min(1, (enterY - rect.top) / Math.max(1, enterY - landY)));
        iftarProgressRef.current = ip;
        iftarActiveRef.current = rect.top < vh * 0.9 && rect.bottom > vh * 0.08;
        iftarPastRef.current = rect.bottom <= vh * 0.08;
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleStartFlight = () => {
    const canopy = document.getElementById("canopy");
    if (!canopy) return;
    const targetY = Math.max(0, canopy.offsetHeight - window.innerHeight) * 0.48;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const handleJumpToDay = (day: number) => {
    const ripening = document.getElementById("ripening");
    if (!ripening) return;
    const p = Math.max(0, Math.min(1, (day - 1) / 199));
    const scrollable = Math.max(1, ripening.offsetHeight - window.innerHeight);
    window.scrollTo({ top: ripening.offsetTop + p * scrollable, behavior: "smooth" });
  };

  const handleToggleLocale = () => {
    setLocale((prev) => {
      const next: Locale = prev === "en" ? "bn" : "en";
      saveLocale(next);
      return next;
    });
  };

  const handleAddVariety = (variety: ProductRecord, variant?: ProductVariantRecord) => {
    const vtx = getProductText(variety, locale);
    const activeVariant =
      variant ??
      (variety.variants || []).find((v) => v.isActive && v.isDefault) ??
      (variety.variants || []).find((v) => v.isActive);
    const unitPrice = activeVariant ? activeVariant.priceBdt : variety.samplePriceBdt;
    const weightLabel = activeVariant ? activeVariant.label : variety.packWeight;

    setBoxItems((prev) => {
      const key = `var-${variety.id}-${activeVariant?.id ?? "base"}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          kind: "product",
          id: variety.id,
          variantId: activeVariant?.id,
          variantLabel: activeVariant?.label,
          name: variety.name,
          subtitle: `${weightLabel} · ${vtx.origin}`,
          unitPriceBdt: unitPrice,
          qty: 1,
        },
      ];
    });
    setBagOpen(true);
  };

  const handleAddGiftBox = (preset: GiftPresetRecord, note: string) => {
    const gtx = getGiftText(preset, locale);
    const trimmed = note.trim().slice(0, 140);
    setBoxItems((prev) => {
      const key = `gift-${preset.id}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, qty: i.qty + 1, note: trimmed || i.note } : i
        );
      }
      return [
        ...prev,
        {
          key,
          kind: "gift",
          id: preset.id,
          name: preset.name,
          subtitle: trimmed ? `${locale === "bn" ? "নোট:" : "Note:"} “${trimmed.slice(0, 48)}”` : gtx.subtitle,
          unitPriceBdt: preset.samplePriceBdt,
          qty: 1,
          note: trimmed,
        },
      ];
    });
    setBagOpen(true);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setBoxItems((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemove = (key: string) => {
    setBoxItems((prev) => prev.filter((item) => item.key !== key));
  };

  const totalCount = boxItems.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen w-full overflow-x-clip">
      <SiteHeader
        brandName={settings.brand_name}
        atmosphere={atmosphere}
        onToggleAtmosphere={() =>
          setAtmosphere((a) => (a === "dawn" ? "maghrib" : "dawn"))
        }
        locale={locale}
        onToggleLocale={handleToggleLocale}
        boxCount={totalCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <IftarLocationPrompt
        atmosphere={atmosphere}
        locale={locale}
        hasAnnouncement={Boolean(
          settings.show_announcement &&
            (settings.announcement_text_en || settings.announcement_text_bn)
        )}
        onAllowLocation={(loc) => setIftarLocationOverride(loc)}
      />

      {settings.show_announcement && (settings.announcement_text_en || settings.announcement_text_bn) && (
        <div
          className={`fixed top-16 sm:top-20 left-0 right-0 z-40 text-center px-4 py-1.5 font-ui text-xs font-semibold border-b ${
            atmosphere === "maghrib"
              ? "bg-[#3C4A33] text-[#EFE3CE] border-[#B88B4A]/35"
              : "bg-[#2D1C14] text-[#EFE3CE] border-[#B88B4A]/35"
          }`}
        >
          <span className={locale === "bn" ? "font-bn" : ""}>
            {locale === "bn"
              ? settings.announcement_text_bn || settings.announcement_text_en
              : settings.announcement_text_en}
          </span>
        </div>
      )}

      {/* Keep left-side mask active only while palm is fading out so traveling date reaches #ripening LEFT video cleanly */}
      {vis.canopy && (
        <CinematicOasisCanvas
          heroProgressRef={heroProgressRef}
          pageProgressRef={pageProgressRef}
          anchorsRef={anchorsRef}
          iftarProgressRef={iftarProgressRef}
          iftarActiveRef={iftarActiveRef}
          iftarPastRef={iftarPastRef}
          iftarBowlNdcRef={iftarBowlNdcRef}
          atmosphere={atmosphere}
          maskLeftForHero={heroProgressHud < 0.985}
          isMobileLayout={isMobileLayout}
          showFloatingDate={showFloatingDate}
        />
      )}

      {/* Cinematic stage whisper elevated cleanly above WebGL canvas (z-40) */}
      <div
        className={`pointer-events-none fixed bottom-4 left-4 lg:bottom-8 lg:left-1/2 lg:-translate-x-1/2 z-40 transition-all duration-400 ${
          heroProgressHud > 0.2 && heroProgressHud < 0.96
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-3"
        }`}
      >
        <div
          className={`px-5 py-2 rounded-full border font-ui text-xs font-semibold tracking-wide flex items-center gap-3 shadow-sm ${
            locale === "bn" ? "font-bn" : ""
          } ${
            atmosphere === "maghrib"
              ? "bg-[#291B14]/90 border-[#B88B4A]/50 text-[#EFE3CE]"
              : "bg-[#EDE3D0]/94 border-[#8B6441]/45 text-[#2D1C14]"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#C87B2D]" />
          <span>{getStageLabel(heroProgressHud, locale)}</span>
          <span className="opacity-65 tabular-nums">
            {locale === "bn"
              ? `${toBnDigits(Math.round(heroProgressHud * 100))}%`
              : `${Math.round(heroProgressHud * 100)}%`}
          </span>
        </div>
      </div>

      <DayProgressRail locale={locale} />

      <main className="relative">
        {vis.canopy && (
          <HeroPalmChapter
            brandName={settings.brand_name}
            atmosphere={atmosphere}
            locale={locale}
            heroStageLabel={getStageLabel(heroProgressHud, locale)}
            heroProgress={heroProgressHud}
            onStartFlight={handleStartFlight}
          />
        )}

        {vis.ripening && (
          <RipeningChapter
            ripenDay={ripenDay}
            onJumpToDay={handleJumpToDay}
            atmosphere={atmosphere}
            locale={locale}
          />
        )}

        {vis.anatomy && <AnatomyChapter atmosphere={atmosphere} locale={locale} />}

        {vis.oasis && <OasisTerroirChapter locale={locale} regions={regions} />}

        {vis.heritage && <HeritageChapter locale={locale} />}

        {vis.iftar && (
          <IftarSofraChapter
            locale={locale}
            locationOverride={iftarLocationOverride}
          />
        )}

        {vis.collection && (
          <CollectionChapter
            atmosphere={atmosphere}
            locale={locale}
            categories={categories}
            products={products}
            stockUrgencyText={settings.stock_urgency_text}
            onAddToBox={handleAddVariety}
          />
        )}

        {vis.pairing && (
          <PairingFinderChapter
            atmosphere={atmosphere}
            locale={locale}
            products={products}
            onAddToBox={handleAddVariety}
          />
        )}

        {vis.gifting && (
          <GiftingChapter
            brandName={settings.brand_name}
            locale={locale}
            gifts={gifts}
            products={products}
            onAddGiftBox={handleAddGiftBox}
          />
        )}
      </main>

      <MajlisFooter locale={locale} settings={settings} />

      <IftarBoxDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={boxItems}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        atmosphere={atmosphere}
        locale={locale}
        whatsappNumber={settings.whatsapp_number}
        freeShippingThreshold={settings.free_shipping_threshold}
      />

      <WhatsAppFloatingWidget
        whatsappNumber={settings.whatsapp_number}
        brandName={settings.brand_name}
        locale={locale}
      />
    </div>
  );
}
