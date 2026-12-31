"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Package,
  Truck,
  Search,
  AlertCircle,
  MessageCircle,
  Home,
} from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import type { Locale } from "@/components/SiteHeader";
import { formatBdt, getSavedLocale, saveLocale } from "@/lib/i18nBn";
import { buildWhatsAppSendUrl, openWhatsAppUrl } from "@/lib/whatsapp";

const STEPS = [
  { key: "Pending", labelEn: "Order Placed", labelBn: "অর্ডার হয়েছে", Icon: CheckCircle2 },
  { key: "Confirmed", labelEn: "Confirmed", labelBn: "নিশ্চিত", Icon: Package },
  { key: "Shipped", labelEn: "On the Way", labelBn: "পথে আছে", Icon: Truck },
  { key: "Delivered", labelEn: "Delivered", labelBn: "পৌঁছে গেছে", Icon: Home },
];

function statusIndex(status: string): number {
  if (status === "Pending") return 0;
  if (status === "Confirmed" || status === "Packed") return 1;
  if (status === "Shipped") return 2;
  if (status === "Delivered") return 3;
  return -1;
}

function TrackOrderInner() {
  const params = useSearchParams();
  const [locale, setLocale] = useState<Locale>("en");
  const isBn = locale === "bn";
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [message, setMessage] = useState("");
  const [waNumber, setWaNumber] = useState(process.env.NEXT_PUBLIC_WHATSAPP_FALLBACK || "+8801700000000");
  const [brandName, setBrandName] = useState("Muslim Corner");

  useEffect(() => {
    setLocale(getSavedLocale());
    const presetOrder = params.get("order");
    if (presetOrder) setOrderNumber(presetOrder);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings?.whatsapp_number) setWaNumber(d.settings.whatsapp_number);
        if (d?.settings?.brand_name) setBrandName(d.settings.brand_name);
      })
      .catch(() => {});
  }, [params]);

  const toggleLocale = () => {
    setLocale((prev) => {
      const next: Locale = prev === "en" ? "bn" : "en";
      saveLocale(next);
      return next;
    });
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    setOrder(null);
    setMessage("");

    try {
      const url = `/api/orders/track?order=${encodeURIComponent(
        orderNumber.trim()
      )}&phone=${encodeURIComponent(phone.trim())}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.found && data.order) {
        setOrder(data.order);
      } else {
        setMessage(
          data.message || (isBn ? "এই তথ্যে কোনো অর্ডার পাওয়া যায়নি।" : "No matching order found.")
        );
      }
    } catch {
      setMessage(
        isBn
          ? "এখন অর্ডার স্ট্যাটাস দেখা যাচ্ছে না। অনুগ্রহ করে একটু পর চেষ্টা করুন।"
          : "Unable to check order status right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = order ? statusIndex(order.order_status) : -1;

  return (
    <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain py-12 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className={`inline-flex items-center gap-2 font-ui text-xs font-semibold px-4 py-2 rounded-full border border-[#8B6441]/40 hover:bg-[#DFCEB4] ${isBn ? "font-bn" : ""}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isBn ? "হোম" : "Home"}
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLocale}
              className="px-3 py-1.5 rounded-full border border-[#8B6441]/40 font-ui text-xs font-semibold hover:bg-[#DFCEB4]"
            >
              {isBn ? "EN" : "বাংলা"}
            </button>
            <Link href="/checkout" className={`font-ui text-xs font-semibold underline text-[#7C4227] ${isBn ? "font-bn" : ""}`}>
              {isBn ? "চেকআউটে যান" : "Go to Checkout"}
            </Link>
          </div>
        </div>

        <div className="text-center space-y-3">
          <h1 className={isBn ? "font-bn font-bold text-4xl sm:text-5xl" : "font-display text-4xl sm:text-5xl"}>
            {isBn ? "আপনার অর্ডার ট্র্যাক করুন" : "Track Your Order"}
          </h1>
          <p className={`font-ui text-sm text-[#583F2F] max-w-md mx-auto ${isBn ? "font-bn" : ""}`}>
            {isBn
              ? "নিরাপদে অর্ডারের অবস্থা জানতে অর্ডার নম্বর ও মোবাইল নম্বর দুটিই লিখুন।"
              : "Enter both your Order Number and mobile phone number for private, secure lookup."}
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end soft-oasis-shadow"
        >
          <label className={`sm:col-span-5 space-y-1.5 block font-ui ${isBn ? "font-bn" : ""}`}>
            <span className="text-xs font-semibold text-[#583F2F]">
              {isBn ? "অর্ডার নম্বর" : "Order Number"}
            </span>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="MC-2026-123456"
              className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm uppercase focus:outline-none focus:border-[#7C4227]"
            />
          </label>
          <label className={`sm:col-span-5 space-y-1.5 block font-ui ${isBn ? "font-bn" : ""}`}>
            <span className="text-xs font-semibold text-[#583F2F]">
              {isBn ? "মোবাইল নম্বর" : "Mobile Phone Number"}
            </span>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm tabular-nums focus:outline-none focus:border-[#7C4227]"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className={`sm:col-span-2 py-3 px-4 rounded-xl bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-ui text-sm font-semibold inline-flex items-center justify-center gap-1.5 ${isBn ? "font-bn" : ""}`}
          >
            <Search className="w-4 h-4" />
            {loading ? "..." : isBn ? "খুঁজুন" : "Find"}
          </button>
        </form>

        {searched && (
          order ? (
            <div className="rounded-3xl border border-[#B88B4A]/40 bg-[#F4EBD9] p-6 sm:p-9 space-y-7 soft-oasis-shadow">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#B88B4A]/30">
                <div>
                  <div className={`font-ui text-xs text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                    {isBn ? "অর্ডার রেফারেন্স" : "Order Reference"}
                  </div>
                  <div className="font-serif font-semibold text-2xl sm:text-3xl">{order.order_number}</div>
                </div>
                <span
                  className={`px-4 py-1.5 rounded-full font-ui text-xs font-semibold ${
                    order.order_status === "Cancelled"
                      ? "bg-[#7C4227] text-[#EFE3CE]"
                      : "bg-[#3C4A33] text-[#EFE3CE]"
                  }`}
                >
                  {order.order_status}
                </span>
              </div>

              {order.order_status !== "Cancelled" && (
                <div className="grid grid-cols-4 gap-2 text-center">
                  {STEPS.map((st, idx) => {
                    const done = idx <= activeIdx;
                    return (
                      <div key={st.key} className="space-y-2">
                        <div
                          className={`w-10 h-10 mx-auto rounded-full border flex items-center justify-center ${
                            done
                              ? "bg-[#3C4A33] border-[#3C4A33] text-[#EFE3CE]"
                              : "bg-[#EDE3D0] border-[#8B6441]/35 text-[#8B6441]"
                          }`}
                        >
                          <st.Icon className="w-5 h-5" />
                        </div>
                        <div className={`font-ui text-xs font-semibold ${isBn ? "font-bn" : ""}`}>
                          {isBn ? st.labelBn : st.labelEn}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className={`rounded-2xl bg-[#EDE3D0] border border-[#B88B4A]/30 p-5 space-y-2 font-ui text-sm ${isBn ? "font-bn" : ""}`}>
                <div className="flex justify-between">
                  <span className="opacity-75">{isBn ? "গ্রাহক" : "Customer"}</span>
                  <span className="font-semibold">{order.customer_name} · {order.district}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-75">{isBn ? "সম্ভাব্য ডেলিভারি" : "Estimated Delivery"}</span>
                  <span>{order.estimated_delivery}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#B88B4A]/25">
                  <span className="opacity-75">{isBn ? `মোট (${order.payment_method})` : `Total (${order.payment_method})`}</span>
                  <span className="font-bold text-[#7C4227] tabular-nums">{formatBdt(Number(order.total_bdt), locale)}</span>
                </div>
                {order.payment_status && (
                  <div className="flex justify-between text-xs pt-1">
                    <span className="opacity-75">{isBn ? "পেমেন্ট অবস্থা" : "Payment Status"}</span>
                    <span className="font-semibold capitalize text-[#3C4A33]">
                      {order.payment_status.replace("_", " ")}
                    </span>
                  </div>
                )}
                {(order.courier_name || order.tracking_code) && (
                  <div className="flex justify-between text-xs pt-1">
                    <span className="opacity-75">{isBn ? "কুরিয়ার ও ট্র্যাকিং" : "Courier & Tracking"}</span>
                    <span className="font-semibold tabular-nums">
                      {[order.courier_name, order.tracking_code].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  openWhatsAppUrl(
                    buildWhatsAppSendUrl(
                      waNumber,
                      `Assalamu Alaikum! Checking on my ${brandName} order *${order.order_number}* (Status: ${order.order_status}).`
                    )
                  )
                }
                className={`w-full py-3.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-ui text-sm font-semibold inline-flex items-center justify-center gap-2 ${isBn ? "font-bn" : ""}`}
              >
                <MessageCircle className="w-4 h-4" />
                {isBn ? "এই অর্ডার সম্পর্কে WhatsApp-এ জিজ্ঞাসা করুন" : "Ask About This Order on WhatsApp"}
              </button>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#B88B4A]/35 bg-[#DFCEB4]/75 p-8 text-center space-y-2">
              <AlertCircle className="w-7 h-7 text-[#7C4227] mx-auto" />
              <div className={`font-semibold text-xl ${isBn ? "font-bn" : "font-serif"}`}>
                {isBn ? "অর্ডার পাওয়া যায়নি" : "Order Not Found"}
              </div>
              <p className={`font-ui text-sm text-[#583F2F] ${isBn ? "font-bn" : ""}`}>{message}</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#EDE3D0]" />}>
      <TrackOrderInner />
    </Suspense>
  );
}
