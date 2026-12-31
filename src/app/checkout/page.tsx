"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Printer,
  ShieldCheck,
  Ticket,
  Truck,
  Trash2,
  Plus,
  Minus,
} from "lucide-react";
import {
  clearCartStorage,
  loadCartFromStorage,
  saveCartToStorage,
  type CartItem,
} from "@/lib/cartStorage";
import { DEFAULT_STORE_SETTINGS, type OrderRecord, type PaymentMethod, type StoreSettings } from "@/lib/types";
import {
  buildQuickBoxWhatsAppMessage,
  buildWhatsAppSendUrl,
  openWhatsAppUrl,
} from "@/lib/whatsapp";
import type { Locale } from "@/components/SiteHeader";
import { formatBdt, getSavedLocale, saveLocale, toBnDigits } from "@/lib/i18nBn";

const DISTRICTS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
  "Cumilla",
  "Gazipur",
  "Narayanganj",
  "Outside Dhaka",
];

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const isBn = locale === "bn";

  // Customer form
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [thana, setThana] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [transactionId, setTransactionId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponFeedback, setCouponFeedback] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Submit & Confirmation
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmed, setConfirmed] = useState<{
    order: OrderRecord;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    setItems(loadCartFromStorage());
    setLocale(getSavedLocale());
    setLoaded(true);
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          const s = d.settings as StoreSettings;
          setSettings(s);
          if (!s.cod_enabled) {
            if (s.bkash_enabled) setPaymentMethod("BKASH");
            else if (s.nagad_enabled) setPaymentMethod("NAGAD");
            else if (s.rocket_enabled) setPaymentMethod("ROCKET");
          }
        }
      })
      .catch(() => {});

    // Auto-fill saved address & details when a customer is signed in!
    fetch("/api/customer/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d?.user) {
          setSignedInEmail(d.user.email || null);
          const p = d.profile;
          if (p) {
            setCustomerName((prev) => prev || p.full_name || "");
            setCustomerPhone((prev) => prev || p.phone || "");
            setCustomerEmail((prev) => prev || p.email || d.user.email || "");
            setAddress((prev) => prev || p.address || "");
            if (p.district) setDistrict(p.district);
            setThana((prev) => prev || p.thana || "");
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (loaded) saveCartToStorage(items);
  }, [items, loaded]);

  const subtotal = items.reduce((s, i) => s + i.unitPriceBdt * i.qty, 0);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const isDhaka =
    district.toLowerCase().includes("dhaka") &&
    !district.toLowerCase().includes("outside");
  const rawDelivery = isDhaka
    ? settings.delivery_charge_dhaka
    : settings.delivery_charge_outside;
  const deliveryCharge =
    settings.free_shipping_threshold > 0 &&
    subtotal - discount >= settings.free_shipping_threshold
      ? 0
      : rawDelivery;
  const totalPayable = Math.max(0, subtotal - discount + deliveryCharge);

  const updateQty = (key: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim() || subtotal <= 0) return;
    setCheckingCoupon(true);
    setCouponFeedback("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedCoupon({
          code: data.code,
          discount: Number(data.discount_bdt || 0),
          message: data.message,
        });
        setCouponFeedback(data.message);
      } else {
        setAppliedCoupon(null);
        setCouponFeedback(data.message || "Invalid coupon code.");
      }
    } catch {
      setCouponFeedback("Could not validate coupon right now.");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          address,
          district,
          thana,
          customerNote,
          paymentMethod,
          transactionId,
          senderPhone,
          couponCode: appliedCoupon?.code || "",
          items: items.map((i) => ({
            kind: i.kind,
            id: i.id,
            variantId: i.variantId,
            qty: i.qty,
            note: i.note,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSubmitError(data.error || "Could not submit order. Please try again.");
        setSubmitting(false);
        return;
      }

      clearCartStorage();
      setItems([]);
      setConfirmed({ order: data.order, whatsappUrl: data.whatsappUrl });

      // Redirect seamlessly to WhatsApp (matching RAIB flow!)
      openWhatsAppUrl(data.whatsappUrl);
    } catch {
      setSubmitError("Network error. You can still send your order directly on WhatsApp below.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFallbackWhatsApp = () => {
    const msg = buildQuickBoxWhatsAppMessage(items, subtotal, settings.brand_name);
    const url = buildWhatsAppSendUrl(settings.whatsapp_number, msg);
    openWhatsAppUrl(url);
  };

  const enabledPayments = (["COD", "BKASH", "NAGAD", "ROCKET"] as PaymentMethod[]).filter((m) => {
    if (m === "COD") return settings.cod_enabled !== false;
    if (m === "BKASH") return settings.bkash_enabled !== false;
    if (m === "NAGAD") return settings.nagad_enabled !== false;
    if (m === "ROCKET") return settings.rocket_enabled !== false;
    return true;
  });

  const paymentNumber =
    paymentMethod === "BKASH"
      ? settings.bkash_number
      : paymentMethod === "NAGAD"
      ? settings.nagad_number
      : settings.rocket_number;

  const toggleLocale = () => {
    setLocale((prev) => {
      const next: Locale = prev === "en" ? "bn" : "en";
      saveLocale(next);
      return next;
    });
  };

  if (confirmed) {
    const { order, whatsappUrl } = confirmed;
    return (
      <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain py-14 px-5 print:bg-white print:p-0">
        <div className="max-w-2xl mx-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F5ECDB] p-8 sm:p-10 space-y-6 soft-oasis-shadow print:border-none print:shadow-none">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#3C4A33] text-[#EFE3CE] flex items-center justify-center print:hidden">
              <Check className="w-7 h-7" />
            </div>
            <h1 className={isBn ? "font-bn font-bold text-3xl sm:text-4xl" : "font-display text-3xl sm:text-4xl"}>
              {isBn ? "অর্ডার নিশ্চিত হয়েছে" : "Order Confirmed"}
            </h1>
            <p className={`font-ui text-xs font-semibold text-[#7C4227] ${isBn ? "font-bn" : ""}`}>
              {isBn
                ? `ইনভয়েস #${order.order_number} · অবস্থা: ${order.order_status}`
                : `Invoice #${order.order_number} · Status: ${order.order_status}`}
            </p>
            <p className={`font-ui text-sm text-[#583F2F] max-w-md print:hidden ${isBn ? "font-bn" : ""}`}>
              {isBn
                ? "আলহামদুলিল্লাহ, আপনার অর্ডারটি নিরাপদে সংরক্ষণ হয়েছে। WhatsApp নিজে থেকে না খুললে নিচের বাটনে ক্লিক করুন।"
                : "Your order has been saved safely. Click below if WhatsApp did not open automatically."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] p-5 space-y-3 font-ui text-sm">
            <div className="flex justify-between gap-4">
              <span className="opacity-75">{isBn ? "গ্রাহক" : "Customer"}</span>
              <span className="font-semibold text-right">{order.customer_name} ({order.customer_phone})</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="opacity-75">{isBn ? "ঠিকানা" : "Address"}</span>
              <span className="font-medium text-right max-w-xs">{order.address}, {order.district}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="opacity-75">{isBn ? "পেমেন্ট" : "Payment"}</span>
              <span className="font-semibold text-right">
                {order.payment_method}
                {order.payment_method !== "COD" && order.transaction_id
                  ? ` · TrxID: ${order.transaction_id}`
                  : ""}
              </span>
            </div>
            {order.payment_status && order.payment_method !== "COD" && (
              <div className="flex justify-between gap-4 text-xs">
                <span className="opacity-75">{isBn ? "পেমেন্ট অবস্থা" : "Payment Status"}</span>
                <span className="font-semibold text-[#C87B2D] capitalize">
                  {order.payment_status.replace("_", " ")}
                </span>
              </div>
            )}
            <div className="pt-3 border-t border-[#B88B4A]/30 space-y-2">
              {order.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-xs">
                  <span>{it.name} ×{isBn ? toBnDigits(it.qty) : it.qty}</span>
                  <span className="tabular-nums font-semibold">{formatBdt(Number(it.line_total_bdt), locale)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#B88B4A]/35 flex justify-between text-base font-bold tabular-nums">
              <span>{isBn ? "মোট প্রদেয়" : "Total Payable"}</span>
              <span className="text-[#7C4227]">{formatBdt(Number(order.total_bdt), locale)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden">
            <button
              type="button"
              onClick={() => openWhatsAppUrl(whatsappUrl)}
              className={`py-3.5 px-5 rounded-full bg-[#3C4A33] hover:bg-[#2D3826] text-[#EFE3CE] font-ui text-sm font-semibold inline-flex items-center justify-center gap-2 transition ${isBn ? "font-bn" : ""}`}
            >
              <MessageCircle className="w-4 h-4" />
              {isBn ? "WhatsApp-এ অর্ডার খুলুন" : "Open Order in WhatsApp"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={`py-3.5 px-5 rounded-full border border-[#8B6441]/50 hover:bg-[#DFCEB4] font-ui text-sm font-semibold inline-flex items-center justify-center gap-2 transition ${isBn ? "font-bn" : ""}`}
            >
              <Printer className="w-4 h-4" />
              {isBn ? "ইনভয়েস প্রিন্ট করুন" : "Print Invoice"}
            </button>
          </div>

          <div className={`flex flex-wrap items-center justify-center gap-6 pt-2 font-ui text-xs text-[#583F2F] print:hidden ${isBn ? "font-bn" : ""}`}>
            <Link href={`/track-order?order=${encodeURIComponent(order.order_number)}`} className="underline hover:text-[#2D1C14]">
              {isBn ? "অর্ডার ট্র্যাক করুন" : "Track This Order"}
            </Link>
            <Link href="/" className="underline hover:text-[#2D1C14]">
              {isBn ? "হোমপেজে ফিরে যান" : `Return to ${settings.brand_name}`}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain py-10 sm:py-14 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#B88B4A]/35 pb-5">
          <div className="flex items-center gap-4">
            <Link
              href="/#collection"
              className="p-2.5 rounded-full border border-[#8B6441]/40 hover:bg-[#DFCEB4] transition"
              aria-label="Back to collection"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className={isBn ? "font-bn font-bold text-3xl sm:text-4xl leading-tight" : "font-display text-3xl sm:text-4xl leading-none"}>
                {isBn ? "চেকআউট ও WhatsApp অর্ডার" : "Checkout and WhatsApp Order"}
              </h1>
              <p className={`font-ui text-xs sm:text-sm text-[#583F2F] mt-1 ${isBn ? "font-bn" : ""}`}>
                {isBn
                  ? "আপনার অর্ডার নিরাপদে সংরক্ষিত হয় এবং নিশ্চিত করার জন্য সরাসরি WhatsApp-এ খুলে যায়।"
                  : "Your order is saved securely and opens directly in WhatsApp for confirmation."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLocale}
              className="px-3 py-1.5 rounded-full border border-[#8B6441]/40 font-ui text-xs font-semibold hover:bg-[#DFCEB4]"
            >
              {isBn ? "EN" : "বাংলা"}
            </button>
            <Link href="/track-order" className={`font-ui text-xs font-semibold underline text-[#7C4227] ${isBn ? "font-bn" : ""}`}>
              {isBn ? "অর্ডার ট্র্যাক করুন" : "Track Existing Order"}
            </Link>
          </div>
        </div>

        {loaded && items.length === 0 ? (
          <div className="max-w-lg mx-auto text-center py-16 space-y-4 rounded-3xl border border-[#B88B4A]/35 bg-[#DFCEB4]/65 p-8">
            <h2 className={isBn ? "font-bn font-bold text-3xl" : "font-display text-3xl"}>
              {isBn ? "আপনার ইফতার বক্স খালি" : "Your Iftar box is empty"}
            </h2>
            <p className={`font-ui text-sm text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
              {isBn
                ? "চেকআউটের আগে সংগ্রহ থেকে পছন্দের খেজুর বা উপহারের বক্স যুক্ত করুন।"
                : "Add dates or a keepsake box from the collection before checking out."}
            </p>
            <Link
              href="/#collection"
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-ui text-sm font-semibold ${isBn ? "font-bn" : ""}`}
            >
              {isBn ? "খেজুর দেখুন" : "Browse Dates"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Checkout Form */}
            <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-6">
              <div className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className={`font-semibold text-2xl flex items-center gap-2 ${isBn ? "font-bn" : "font-serif"}`}>
                    <Truck className="w-5 h-5 text-[#7C4227]" />
                    {isBn ? "ডেলিভারির তথ্য" : "Delivery Details"}
                  </h2>
                  {signedInEmail ? (
                    <span className={`text-[11px] font-ui font-semibold px-3 py-1 rounded-full bg-[#3C4A33]/12 text-[#2E3927] border border-[#3C4A33]/25 ${isBn ? "font-bn" : ""}`}>
                      {isBn
                        ? `সাইন ইন করা আছে · ঠিকানা লোড হয়েছে`
                        : `Signed in · saved address loaded`}
                    </span>
                  ) : (
                    <Link
                      href="/account"
                      className={`text-xs font-ui underline text-[#7C4227] ${isBn ? "font-bn" : ""}`}
                    >
                      {isBn
                        ? "অ্যাকাউন্টে লগইন করে ঠিকানা সেভ রাখুন"
                        : "Sign in to save address & order history"}
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-ui text-sm">
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "পূর্ণ নাম *" : "Full Name *"}
                    </span>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={isBn ? "যেমন: আবদুল্লাহ রহমান" : "e.g. Abdullah Rahman"}
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                    />
                  </label>
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "মোবাইল নম্বর *" : "Mobile Number *"}
                    </span>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227] tabular-nums"
                    />
                  </label>
                </div>

                <label className="space-y-1.5 block font-ui text-sm">
                  <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                    {isBn ? "সম্পূর্ণ ঠিকানা *" : "Full Delivery Address *"}
                  </span>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={isBn ? "বাসা, রোড, ব্লক, এলাকা..." : "House, Road, Block, Area..."}
                    className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-ui text-sm">
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "জেলা *" : "District *"}
                    </span>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d === "Dhaka"
                            ? isBn
                              ? `ঢাকা (${formatBdt(settings.delivery_charge_dhaka, locale)})`
                              : `Dhaka (৳${settings.delivery_charge_dhaka})`
                            : d === "Outside Dhaka"
                            ? isBn
                              ? `ঢাকার বাইরে (${formatBdt(settings.delivery_charge_outside, locale)})`
                              : `Outside Dhaka (৳${settings.delivery_charge_outside})`
                            : d}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "থানা / এলাকা (ঐচ্ছিক)" : "Thana / Area (optional)"}
                    </span>
                    <input
                      type="text"
                      value={thana}
                      onChange={(e) => setThana(e.target.value)}
                      placeholder={isBn ? "যেমন: ধানমন্ডি / বনানী" : "e.g. Dhanmondi / Banani"}
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-ui text-sm">
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "ইমেইল (ঐচ্ছিক)" : "Email (optional)"}
                    </span>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                    />
                  </label>
                  <label className="space-y-1.5 block">
                    <span className={`text-xs font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                      {isBn ? "ডেলিভারি নোট (ঐচ্ছিক)" : "Delivery Note (optional)"}
                    </span>
                    <input
                      type="text"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder={isBn ? "যেমন: ডেলিভারির আগে কল করবেন" : "e.g. Call before delivery"}
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                    />
                  </label>
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 sm:p-8 space-y-5">
                <h2 className={`font-semibold text-2xl flex items-center gap-2 ${isBn ? "font-bn" : "font-serif"}`}>
                  <ShieldCheck className="w-5 h-5 text-[#7C4227]" />
                  {isBn ? "পেমেন্ট পদ্ধতি" : "Payment Method"}
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-ui text-xs font-semibold">
                  {(enabledPayments.length > 0 ? enabledPayments : (["COD"] as PaymentMethod[])).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-3 px-2 rounded-xl border transition ${isBn ? "font-bn" : ""} ${
                        paymentMethod === m
                          ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                          : "bg-[#EDE3D0] text-[#583F2F] border-[#8B6441]/35 hover:border-[#2D1C14]"
                      }`}
                    >
                      {m === "COD" ? (isBn ? "ক্যাশ অন ডেলিভারি" : "Cash on Delivery") : m}
                    </button>
                  ))}
                </div>

                {paymentMethod !== "COD" && (
                  <div className="p-4 rounded-2xl border border-[#B88B4A]/40 bg-[#EDE3D0] space-y-3 font-ui text-sm">
                    <div className={`text-xs text-[#583F2F] space-y-1 ${isBn ? "font-bn" : ""}`}>
                      {paymentNumber ? (
                        <div>
                          {paymentMethod === "BKASH"
                            ? isBn
                              ? `বিকাশ (${settings.bkash_account_type || "Personal"}): `
                              : `bKash (${settings.bkash_account_type || "Personal"}): `
                            : isBn
                            ? `সেন্ড মানি (${paymentMethod}): `
                            : `Send Money (${paymentMethod}): `}
                          <strong className="text-[#2D1C14] tabular-nums">{paymentNumber}</strong>
                        </div>
                      ) : isBn ? (
                        <>WhatsApp-এ আমাদের টিমের কাছ থেকে {paymentMethod} নম্বর নিশ্চিত করে নিন অথবা নিচে তথ্য দিন।</>
                      ) : (
                        <>Confirm {paymentMethod} number with our team on WhatsApp or enter your payment details below.</>
                      )}
                      {(isBn ? settings.payment_instructions_bn : settings.payment_instructions_en) && (
                        <div className="opacity-85">
                          {isBn ? settings.payment_instructions_bn : settings.payment_instructions_en}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder={isBn ? "ট্রানজেকশন আইডি (TrxID) *" : "Transaction ID (TrxID) *"}
                        className="px-3.5 py-2.5 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
                      />
                      <input
                        type="tel"
                        required
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder={isBn ? "যে নম্বর থেকে টাকা পাঠিয়েছেন *" : "Sender mobile number *"}
                        className="px-3.5 py-2.5 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227] tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="p-4 rounded-2xl border border-[#7C4227]/45 bg-[#7C4227]/12 text-[#5B2714] font-ui text-sm space-y-2">
                  <p>{submitError}</p>
                  <button
                    type="button"
                    onClick={handleFallbackWhatsApp}
                    className="underline font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isBn
                      ? "বিকল্পভাবে সরাসরি WhatsApp-এ অর্ডার পাঠান"
                      : "Send order directly on WhatsApp instead"}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || items.length === 0}
                className={`w-full py-4 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] disabled:opacity-60 text-[#EFE3CE] font-ui text-sm font-semibold inline-flex items-center justify-center gap-2 transition soft-oasis-shadow ${isBn ? "font-bn" : ""}`}
              >
                <MessageCircle className="w-4 h-4" />
                {submitting
                  ? isBn
                    ? "অর্ডার সংরক্ষণ হচ্ছে..."
                    : "Saving Order..."
                  : isBn
                  ? `অর্ডার নিশ্চিত করুন ও WhatsApp-এ পাঠান (${formatBdt(totalPayable, locale)})`
                  : `Confirm Order & Send to WhatsApp (${formatBdt(totalPayable, locale)})`}
              </button>
            </form>

            {/* Right Summary Column */}
            <aside className="lg:col-span-5 rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 sm:p-7 space-y-5">
              <h2 className={`font-semibold text-2xl ${isBn ? "font-bn" : "font-serif"}`}>
                {isBn ? "অর্ডারের বিবরণ" : "Order Summary"}
              </h2>

              <div className="divide-y divide-[#B88B4A]/25 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.key} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-serif font-semibold text-lg truncate">{item.name}</div>
                      <div className="font-ui text-xs text-[#583F2F] line-clamp-1">{item.subtitle}</div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, -1)}
                          className="p-1 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                          aria-label={isBn ? "কমান" : "Decrease"}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-ui text-xs font-semibold tabular-nums">
                          {isBn ? toBnDigits(item.qty) : item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.key, 1)}
                          className="p-1 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                          aria-label={isBn ? "বাড়ান" : "Increase"}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="p-1 ml-1 rounded-full hover:bg-[#7C4227]/15 text-[#7C4227]"
                          aria-label={isBn ? "মুছে ফেলুন" : "Remove"}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="font-ui text-sm font-semibold tabular-nums shrink-0">
                      {formatBdt(item.unitPriceBdt * item.qty, locale)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form */}
              <form onSubmit={handleApplyCoupon} className="space-y-2 pt-2 border-t border-[#B88B4A]/30">
                <label className={`font-ui text-xs font-semibold text-[#583F2F] flex items-center gap-1.5 ${isBn ? "font-bn" : ""}`}>
                  <Ticket className="w-3.5 h-3.5 text-[#7C4227]" />
                  {isBn
                    ? "প্রোমো কোড (RAMADAN200 বা WELCOME10 ব্যবহার করে দেখুন)"
                    : "Promo Code (try RAMADAN200 or WELCOME10)"}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={isBn ? "কুপন কোড লিখুন..." : "Enter coupon..."}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-ui text-xs uppercase focus:outline-none focus:border-[#7C4227]"
                  />
                  <button
                    type="submit"
                    disabled={checkingCoupon}
                    className={`px-4 py-2.5 rounded-xl bg-[#2D1C14] text-[#EFE3CE] font-ui text-xs font-semibold hover:bg-[#462B1F] ${isBn ? "font-bn" : ""}`}
                  >
                    {checkingCoupon ? "..." : isBn ? "প্রয়োগ করুন" : "Apply"}
                  </button>
                </div>
                {couponFeedback && (
                  <p className={`font-ui text-xs ${appliedCoupon ? "text-[#3C4A33] font-semibold" : "text-[#7C4227]"}`}>
                    {couponFeedback}
                  </p>
                )}
              </form>

              <div className={`space-y-2 pt-3 border-t border-[#B88B4A]/30 font-ui text-sm tabular-nums ${isBn ? "font-bn" : ""}`}>
                <div className="flex justify-between text-[#583F2F]">
                  <span>{isBn ? "মোট পণ্যমূল্য" : "Subtotal"}</span>
                  <span>{formatBdt(subtotal, locale)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#3C4A33] font-semibold">
                    <span>{isBn ? `ছাড় (${appliedCoupon?.code})` : `Discount (${appliedCoupon?.code})`}</span>
                    <span>-{formatBdt(discount, locale)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#583F2F]">
                  <span>
                    {isBn
                      ? `ডেলিভারি (${isDhaka ? "ঢাকা" : "ঢাকার বাইরে"})`
                      : `Delivery (${isDhaka ? "Dhaka" : "Outside Dhaka"})`}
                  </span>
                  <span>
                    {deliveryCharge === 0
                      ? isBn
                        ? "ফ্রি"
                        : "FREE"
                      : formatBdt(deliveryCharge, locale)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-[#B88B4A]/35">
                  <span>{isBn ? "মোট প্রদেয়" : "Total Payable"}</span>
                  <span className="text-[#7C4227]">{formatBdt(totalPayable, locale)}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
