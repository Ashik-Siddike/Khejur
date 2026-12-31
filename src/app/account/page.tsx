"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  LocateFixed,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Save,
  ShoppingBag,
  User,
} from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import type { Locale } from "@/components/SiteHeader";
import { formatBdt, getSavedLocale, saveLocale, toBnDigits } from "@/lib/i18nBn";
import { buildWhatsAppSendUrl, openWhatsAppUrl } from "@/lib/whatsapp";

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

interface CustomerProfile {
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  address: string;
  district: string;
  thana: string;
  saved_location_label: string;
  saved_lat: number | null;
  saved_lng: number | null;
}

export default function AccountPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const isBn = locale === "bn";
  const [checking, setChecking] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [brandName, setBrandName] = useState("Muslim Corner");
  const [waNumber, setWaNumber] = useState(process.env.NEXT_PUBLIC_WHATSAPP_FALLBACK || "+8801700000000");

  // Auth form
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");

  // Profile & orders
  const [profile, setProfile] = useState<CustomerProfile>({
    user_id: "",
    email: "",
    full_name: "",
    phone: "",
    address: "",
    district: "Dhaka",
    thana: "",
    saved_location_label: "",
    saved_lat: null,
    saved_lng: null,
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveToast, setSaveToast] = useState("");
  const [locatingGps, setLocatingGps] = useState(false);

  const loadAccount = useCallback(async () => {
    setChecking(true);
    try {
      const [profR, setR] = await Promise.all([
        fetch("/api/customer/profile"),
        fetch("/api/settings"),
      ]);
      const prof = await profR.json();
      const setD = await setR.json();
      if (setD?.settings?.brand_name) setBrandName(setD.settings.brand_name);
      if (setD?.settings?.whatsapp_number) setWaNumber(setD.settings.whatsapp_number);

      if (prof.authenticated && prof.user) {
        setUserEmail(prof.user.email);
        if (prof.profile) setProfile(prof.profile);
        const ordR = await fetch("/api/customer/orders");
        const ordD = await ordR.json();
        if (ordD.success) setOrders(ordD.orders || []);
      } else {
        setUserEmail(null);
        setOrders([]);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    setLocale(getSavedLocale());
    loadAccount();
  }, [loadAccount]);

  const toggleLocale = () => {
    setLocale((prev) => {
      const next: Locale = prev === "en" ? "bn" : "en";
      saveLocale(next);
      return next;
    });
  };

  const flash = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(""), 3000);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");
    setAuthBusy(true);
    try {
      const endpoint =
        authMode === "login"
          ? "/api/customer/auth/login"
          : "/api/customer/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          authMode === "login"
            ? { email, password }
            : { fullName, phone, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      if (data.needsEmailConfirm) {
        setAuthMessage(data.message || "Please confirm your email, then sign in.");
        setAuthMode("login");
        return;
      }
      setPassword("");
      await loadAccount();
    } catch {
      setAuthError(isBn ? "নেটওয়ার্ক সমস্যা হয়েছে।" : "Network error. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/customer/auth/logout", { method: "POST" });
    setUserEmail(null);
    setOrders([]);
    flash(isBn ? "সাইন আউট হয়েছে" : "Signed out");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        flash(data.error || "Save failed");
        return;
      }
      setProfile(data.profile);
      if (data.profile.saved_lat != null && data.profile.saved_lng != null) {
        try {
          window.localStorage.setItem(
            "mc_iftar_location",
            JSON.stringify({
              lat: data.profile.saved_lat,
              lng: data.profile.saved_lng,
              name: data.profile.saved_location_label || data.profile.district,
              source: "gps",
            })
          );
        } catch {
          // ignore
        }
      }
      flash(isBn ? "তথ্য ও ঠিকানা সংরক্ষিত হয়েছে!" : "Details & location saved!");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveGps = () => {
    if (!("geolocation" in navigator)) {
      flash(isBn ? "ব্রাউজার GPS সাপোর্ট করে না" : "Geolocation unsupported");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const next = {
          ...profile,
          saved_lat: Number(pos.coords.latitude.toFixed(5)),
          saved_lng: Number(pos.coords.longitude.toFixed(5)),
          saved_location_label:
            profile.saved_location_label || profile.thana || profile.district || "Saved GPS",
        };
        setProfile(next);
        try {
          window.localStorage.setItem(
            "mc_iftar_location",
            JSON.stringify({
              lat: next.saved_lat,
              lng: next.saved_lng,
              name: next.saved_location_label,
              source: "gps",
            })
          );
        } catch {
          // ignore
        }
        setLocatingGps(false);
        flash(
          isBn
            ? "GPS লোকেশন সংযুক্ত হয়েছে — নিচে Save বাটনে ক্লিক করুন!"
            : "GPS captured — click Save Details to store in your account!"
        );
      },
      () => {
        setLocatingGps(false);
        flash(isBn ? "লোকেশন অনুমতি পাওয়া যায়নি" : "Location permission denied");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain py-10 sm:py-14 px-5 sm:px-8">
      {saveToast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#291B14] text-[#EFE3CE] border border-[#B88B4A] font-ui text-xs font-semibold soft-oasis-shadow inline-flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-[#DC9B48]" />
          {saveToast}
        </div>
      )}

      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#B88B4A]/35 pb-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 rounded-full border border-[#8B6441]/40 hover:bg-[#DFCEB4] transition"
              aria-label="Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className={isBn ? "font-bn font-bold text-3xl sm:text-4xl" : "font-display text-3xl sm:text-4xl leading-none"}>
                {isBn ? "আমার অ্যাকাউন্ট" : "My Account"}
              </h1>
              <p className={`font-ui text-xs text-[#583F2F] mt-1 ${isBn ? "font-bn" : ""}`}>
                {userEmail
                  ? userEmail
                  : isBn
                  ? `${brandName} — ঠিকানা, লোকেশন ও অর্ডার ইতিহাস`
                  : `${brandName} — saved delivery details, location & order history`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="px-3 py-1.5 rounded-full border border-[#8B6441]/40 font-ui text-xs font-semibold hover:bg-[#DFCEB4]"
            >
              {isBn ? "EN" : "বাংলা"}
            </button>
            <Link
              href="/checkout"
              className={`px-3.5 py-1.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-ui text-xs font-semibold inline-flex items-center gap-1.5 ${isBn ? "font-bn" : ""}`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {isBn ? "চেকআউট" : "Checkout"}
            </Link>
            {userEmail && (
              <button
                type="button"
                onClick={handleLogout}
                className={`px-3 py-1.5 rounded-full border border-[#7C4227]/40 text-[#7C4227] font-ui text-xs font-semibold inline-flex items-center gap-1 ${isBn ? "font-bn" : ""}`}
              >
                <LogOut className="w-3.5 h-3.5" />
                {isBn ? "সাইন আউট" : "Sign Out"}
              </button>
            )}
          </div>
        </div>

        {checking ? (
          <div className="py-16 text-center font-ui text-sm text-[#583F2F]">
            {isBn ? "অ্যাকাউন্ট চেক করা হচ্ছে..." : "Checking account..."}
          </div>
        ) : !userEmail ? (
          /* LOGGED-OUT VIEW: SIGN IN / CREATE ACCOUNT */
          <div className="max-w-md mx-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-7 sm:p-9 space-y-6 soft-oasis-shadow">
            <div className="flex p-1 rounded-full bg-[#DFCEB4] border border-[#8B6441]/25 font-ui text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
                className={`flex-1 py-2 rounded-full transition ${isBn ? "font-bn" : ""} ${
                  authMode === "login" ? "bg-[#2D1C14] text-[#EFE3CE]" : "text-[#583F2F]"
                }`}
              >
                {isBn ? "সাইন ইন" : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
                className={`flex-1 py-2 rounded-full transition ${isBn ? "font-bn" : ""} ${
                  authMode === "register" ? "bg-[#2D1C14] text-[#EFE3CE]" : "text-[#583F2F]"
                }`}
              >
                {isBn ? "নতুন অ্যাকাউন্ট" : "Create Account"}
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className={`space-y-4 font-ui text-sm ${isBn ? "font-bn" : ""}`}>
              {authMode === "register" && (
                <>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#583F2F]">
                      {isBn ? "পূর্ণ নাম *" : "Full Name *"}
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isBn ? "আপনার নাম" : "Your full name"}
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-xs font-semibold text-[#583F2F]">
                      {isBn ? "মোবাইল নম্বর *" : "Mobile Number *"}
                    </span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                </>
              )}

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#583F2F]">
                  {isBn ? "ইমেইল *" : "Email Address *"}
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#583F2F]">
                  {isBn ? "পাসওয়ার্ড *" : "Password *"}
                </span>
                <input
                  type="password"
                  required
                  minLength={authMode === "register" ? 6 : 4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>

              {authError && (
                <div className="p-3 rounded-xl bg-[#7C4227]/12 border border-[#7C4227]/35 text-xs text-[#5B2714]">
                  {authError}
                </div>
              )}
              {authMessage && (
                <div className="p-3 rounded-xl bg-[#3C4A33]/12 border border-[#3C4A33]/35 text-xs text-[#2E3927]">
                  {authMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-semibold transition"
              >
                {authBusy
                  ? "..."
                  : authMode === "login"
                  ? isBn
                    ? "সাইন ইন করুন"
                    : "Sign In"
                  : isBn
                  ? "অ্যাকাউন্ট তৈরি করুন"
                  : "Create Account"}
              </button>
            </form>

            <p className={`text-center font-ui text-xs text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
              {isBn
                ? "অ্যাকাউন্ট ছাড়াই অর্ডার করতে চান? "
                : "Prefer not to sign up? "}
              <Link href="/checkout" className="underline font-semibold text-[#7C4227]">
                {isBn ? "গেস্ট হিসেবে চেকআউট করুন" : "Continue as guest"}
              </Link>
            </p>
          </div>
        ) : (
          /* LOGGED-IN VIEW: SAVED DETAILS / LOCATION + ORDER HISTORY */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Saved Address & Location */}
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-5 rounded-3xl border border-[#B88B4A]/40 bg-[#F4EBD9] p-6 sm:p-7 space-y-4 font-ui text-xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#B88B4A]/25">
                <h2 className={`font-semibold text-xl inline-flex items-center gap-2 ${isBn ? "font-bn" : "font-serif"}`}>
                  <User className="w-4 h-4 text-[#7C4227]" />
                  {isBn ? "সংরক্ষিত ঠিকানা ও তথ্য" : "Saved Details & Location"}
                </h2>
              </div>

              <label className="space-y-1 block">
                <span className={`font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                  {isBn ? "পূর্ণ নাম" : "Full Name"}
                </span>
                <input
                  type="text"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm"
                />
              </label>

              <label className="space-y-1 block">
                <span className={`font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                  {isBn ? "মোবাইল নম্বর" : "Mobile Number"}
                </span>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm tabular-nums"
                />
              </label>

              <label className="space-y-1 block">
                <span className={`font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                  {isBn ? "সম্পূর্ণ ঠিকানা" : "Delivery Address"}
                </span>
                <textarea
                  rows={2}
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  placeholder={isBn ? "বাসা, রোড, এলাকা..." : "House, Road, Area..."}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className={`font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                    {isBn ? "জেলা" : "District"}
                  </span>
                  <select
                    value={profile.district || "Dhaka"}
                    onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className={`font-semibold text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                    {isBn ? "থানা / এলাকা" : "Thana / Area"}
                  </span>
                  <input
                    type="text"
                    value={profile.thana}
                    onChange={(e) => setProfile({ ...profile, thana: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-sm"
                  />
                </label>
              </div>

              {/* Saved Iftar / GPS Location */}
              <div className="p-3.5 rounded-2xl bg-[#EDE3D0] border border-[#B88B4A]/35 space-y-2">
                <div className={`font-semibold inline-flex items-center gap-1.5 ${isBn ? "font-bn" : ""}`}>
                  <MapPin className="w-3.5 h-3.5 text-[#C87B2D]" />
                  {isBn ? "সংরক্ষিত লোকেশন (ইফতার টাইমারের জন্য)" : "Saved Location (Iftar Timer)"}
                </div>
                <input
                  type="text"
                  value={profile.saved_location_label}
                  onChange={(e) => setProfile({ ...profile, saved_location_label: e.target.value })}
                  placeholder={isBn ? "যেমন: ধানমন্ডি, ঢাকা" : "e.g. Dhanmondi, Dhaka"}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] opacity-75 tabular-nums">
                    {profile.saved_lat != null && profile.saved_lng != null
                      ? `${profile.saved_lat}, ${profile.saved_lng}`
                      : isBn
                      ? "GPS এখনো সংযুক্ত হয়নি"
                      : "No GPS coordinates yet"}
                  </span>
                  <button
                    type="button"
                    disabled={locatingGps}
                    onClick={handleSaveGps}
                    className={`px-3 py-1.5 rounded-full border border-[#8B6441]/40 bg-[#F4EBD9] hover:bg-[#DFCEB4] font-semibold inline-flex items-center gap-1 ${isBn ? "font-bn" : ""}`}
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#C87B2D]" />
                    {locatingGps ? "..." : isBn ? "বর্তমান GPS নিন" : "Use Current GPS"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className={`w-full py-3 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-semibold text-sm inline-flex items-center justify-center gap-2 ${isBn ? "font-bn" : ""}`}
              >
                <Save className="w-4 h-4" />
                {savingProfile
                  ? "..."
                  : isBn
                  ? "তথ্য সংরক্ষণ করুন"
                  : "Save Details"}
              </button>
            </form>

            {/* Order History */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className={`font-semibold text-2xl inline-flex items-center gap-2 ${isBn ? "font-bn" : "font-serif"}`}>
                  <Package className="w-5 h-5 text-[#7C4227]" />
                  {isBn
                    ? `অর্ডারের ইতিহাস (${toBnDigits(orders.length)})`
                    : `Order History (${orders.length})`}
                </h2>
              </div>

              {orders.length === 0 ? (
                <div className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-10 text-center space-y-3">
                  <p className={`font-ui text-sm text-[#583F2F] ${isBn ? "font-bn" : ""}`}>
                    {isBn
                      ? "আপনার অ্যাকাউন্টে এখনো কোনো অর্ডার নেই। চেকআউট করলেই স্বয়ংক্রিয়ভাবে এখানে জমা হবে!"
                      : "No orders on your account yet. Your next checkout will automatically save here!"}
                  </p>
                  <Link
                    href="/#collection"
                    className={`inline-flex px-5 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-ui text-xs font-semibold ${isBn ? "font-bn" : ""}`}
                  >
                    {isBn ? "খেজুর দেখুন" : "Browse Collection"}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.id || o.order_number}
                      className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3 font-ui text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#B88B4A]/25">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-serif font-semibold text-lg">{o.order_number}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold">
                            {o.order_status}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#DFCEB4] text-[#583F2F] font-semibold">
                            {o.payment_method}
                            {o.payment_status ? ` · ${o.payment_status.replace("_", " ")}` : ""}
                          </span>
                        </div>
                        <span className="text-[#583F2F] tabular-nums">
                          {new Date(o.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="space-y-1 text-[#583F2F]">
                        {(o.items || []).map((it, idx) => (
                          <div key={idx} className="flex justify-between gap-2">
                            <span>
                              {it.name}
                              {it.variant_label ? ` [${it.variant_label}]` : ""} ×{it.qty}
                            </span>
                            <span className="tabular-nums font-medium">
                              {formatBdt(Number(it.line_total_bdt), locale, false)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {(o.courier_name || o.tracking_code) && (
                        <div className="text-[11px] bg-[#EDE3D0] rounded-xl px-3 py-1.5 tabular-nums">
                          Courier: <strong>{o.courier_name || "-"}</strong> · Tracking:{" "}
                          <strong>{o.tracking_code || "-"}</strong>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#B88B4A]/25">
                        <span className="font-serif font-bold text-lg text-[#7C4227] tabular-nums">
                          {formatBdt(Number(o.total_bdt), locale, false)}
                        </span>
                        <div className="flex gap-2">
                          <Link
                            href={`/track-order?order=${encodeURIComponent(o.order_number)}`}
                            className={`px-3 py-1.5 rounded-full border border-[#8B6441]/40 font-semibold hover:bg-[#DFCEB4] ${isBn ? "font-bn" : ""}`}
                          >
                            {isBn ? "ট্র্যাক" : "Track"}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              openWhatsAppUrl(
                                buildWhatsAppSendUrl(
                                  waNumber,
                                  `Assalamu Alaikum! Question about my ${brandName} order *${o.order_number}*.`
                                )
                              )
                            }
                            className={`px-3 py-1.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center gap-1 ${isBn ? "font-bn" : ""}`}
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
