"use client";

import Link from "next/link";
import { X, Plus, Minus, Trash2, MessageCircle, ArrowRight } from "lucide-react";
import type { Atmosphere, Locale } from "@/components/SiteHeader";
import type { CartItem } from "@/lib/cartStorage";
import { formatBdt, toBnDigits } from "@/lib/i18nBn";
import {
  buildQuickBoxWhatsAppMessage,
  buildWhatsAppSendUrl,
  openWhatsAppUrl,
} from "@/lib/whatsapp";

export type BoxLineItem = CartItem;

interface IftarBoxDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  atmosphere: Atmosphere;
  locale: Locale;
  whatsappNumber: string;
  freeShippingThreshold: number;
}

export function IftarBoxDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  atmosphere,
  locale,
  whatsappNumber,
  freeShippingThreshold,
}: IftarBoxDrawerProps) {
  if (!open) return null;

  const isDark = atmosphere === "maghrib";
  const isBn = locale === "bn";
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceBdt * item.qty, 0);
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  const handleDirectWhatsApp = () => {
    const msg = buildQuickBoxWhatsAppMessage(items, subtotal);
    const url = buildWhatsAppSendUrl(whatsappNumber, msg);
    openWhatsAppUrl(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E130D]/68 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? "আপনার ইফতার বক্স" : "Your Iftar Box"}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md h-full flex flex-col border-l p-6 sm:p-7 soft-oasis-shadow ${
          isDark
            ? "bg-[#291B14] border-[#B88B4A]/35 text-[#EFE3CE]"
            : "bg-[#EDE3D0] border-[#8B6441]/30 text-[#2D1C14]"
        }`}
      >
        <div className="flex items-center justify-between pb-4 border-b brass-rule">
          <div>
            <h2 className={isBn ? "font-bn font-bold text-2xl sm:text-3xl" : "font-display text-2xl sm:text-3xl"}>
              {isBn ? "আপনার ইফতার বক্স" : "Your Iftar Box"}
            </h2>
            <p className={`font-ui text-xs opacity-75 ${isBn ? "font-bn" : ""}`}>
              {isBn
                ? "স্বয়ংক্রিয়ভাবে সংরক্ষিত · চেকআউট ও WhatsApp-এ অর্ডার করুন"
                : "Saved automatically · Order via Checkout & WhatsApp"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? "ইফতার বক্স বন্ধ করুন" : "Close Iftar box"}
            className="p-2 rounded-full border brass-rule hover:bg-[#B88B4A]/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-2 opacity-80">
              <p className={isBn ? "font-bn font-bold text-2xl" : "font-display text-2xl"}>
                {isBn ? "আপনার বক্সটি এখন খালি" : "Your tray is waiting"}
              </p>
              <p className={`font-ui text-sm ${isBn ? "font-bn" : ""}`}>
                {isBn
                  ? "সংগ্রহ থেকে পছন্দের খেজুর বা একটি উপহারের বক্স যোগ করুন।"
                  : "Choose a harvest from the collection or assemble a keepsake box."}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-3 pb-4 border-b brass-rule"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className={`font-semibold text-xl truncate ${isBn ? "font-bn" : "font-serif"}`}>
                    {item.name}
                  </div>
                  <div className={`font-ui text-xs opacity-75 line-clamp-2 ${isBn ? "font-bn" : ""}`}>
                    {item.subtitle}
                  </div>
                  <div className={`font-ui text-sm font-semibold tabular-nums pt-1 ${isBn ? "font-bn" : ""}`}>
                    {formatBdt(item.unitPriceBdt * item.qty, locale)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={isBn ? `${item.name} কমান` : `Decrease quantity of ${item.name}`}
                    onClick={() => onUpdateQty(item.key, -1)}
                    className="p-1.5 rounded-full border brass-rule hover:bg-[#B88B4A]/20"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-ui text-sm font-semibold w-5 text-center tabular-nums">
                    {isBn ? toBnDigits(item.qty) : item.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={isBn ? `${item.name} বাড়ান` : `Increase quantity of ${item.name}`}
                    onClick={() => onUpdateQty(item.key, 1)}
                    className="p-1.5 rounded-full border brass-rule hover:bg-[#B88B4A]/20"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={isBn ? `${item.name} মুছে ফেলুন` : `Remove ${item.name}`}
                    onClick={() => onRemove(item.key)}
                    className="p-1.5 ml-1 rounded-full hover:bg-[#7C4227]/25"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="pt-4 border-t brass-rule space-y-3">
            {freeShippingThreshold > 0 && (
              <p className={`font-ui text-xs opacity-85 text-center ${isBn ? "font-bn" : ""}`}>
                {remainingForFree === 0
                  ? isBn
                    ? "অভিনন্দন! আপনার অর্ডারে ফ্রি ডেলিভারি চালু হয়েছে।"
                    : "Free delivery unlocked across your order!"
                  : isBn
                  ? `আরও ${formatBdt(remainingForFree, locale)} যোগ করলে ডেলিভারি একদম ফ্রি!`
                  : `Add ${formatBdt(remainingForFree, locale)} more for free delivery`}
              </p>
            )}

            <div className={`flex items-baseline justify-between font-ui tabular-nums ${isBn ? "font-bn" : ""}`}>
              <span className="text-sm font-medium">{isBn ? "মোট মূল্য" : "Subtotal"}</span>
              <span className="text-2xl font-bold">{formatBdt(subtotal, locale)}</span>
            </div>

            <Link
              href="/checkout"
              onClick={onClose}
              className={`w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full font-ui text-sm font-semibold transition ${
                isBn ? "font-bn" : ""
              } ${
                isDark
                  ? "bg-[#B88B4A] text-[#291B14] hover:bg-[#DC9B48]"
                  : "bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
              }`}
            >
              <span>{isBn ? "চেকআউট ও WhatsApp অর্ডার" : "Proceed to Checkout & WhatsApp"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={handleDirectWhatsApp}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-full border font-ui text-xs font-semibold transition ${
                isBn ? "font-bn" : ""
              } ${
                isDark
                  ? "border-[#B88B4A]/50 text-[#EFE3CE] hover:bg-[#B88B4A]/15"
                  : "border-[#8B6441]/45 text-[#2D1C14] hover:bg-[#DFCEB4]"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isBn ? "সরাসরি WhatsApp-এ অর্ডার করুন" : "Quick Order Directly on WhatsApp"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
