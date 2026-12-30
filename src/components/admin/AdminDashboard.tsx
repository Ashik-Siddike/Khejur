"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Database,
  Download,
  Edit3,
  Gift,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Settings,
  ShoppingBag,
  Ticket,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AnalyticsRow,
  CouponRecord,
  GiftPresetRecord,
  OasisRegionRecord,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  StoreSettings,
} from "@/lib/types";
import { DEFAULT_STORE_SETTINGS } from "@/lib/types";
import { buildAdminReplyWhatsAppUrl, openWhatsAppUrl } from "@/lib/whatsapp";
import { RecaptchaBox } from "@/components/admin/RecaptchaBox";

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";

type TabId =
  | "overview"
  | "orders"
  | "products"
  | "gifts"
  | "coupons"
  | "settings"
  | "backup";

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const EMPTY_PRODUCT: ProductRecord = {
  id: "",
  name: "",
  arabic: "",
  origin: "Al-Madinah, KSA",
  regionTag: "Madinah",
  category: "sacred",
  flavorNotes: ["Caramel", "Honey"],
  texture: "Soft & plump",
  ripeness: "Tamr",
  giApprox: "~55",
  fiberG: "6.5 g",
  potassiumMg: "~600 mg",
  antioxidant: "High",
  sweetness: 3,
  chew: 3,
  samplePriceBdt: 1000,
  packWeight: "500 g",
  stockQty: 30,
  isActive: true,
  isFeatured: false,
  badge: "",
  skinHex: "#4D2212",
  highlightHex: "#8B4221",
  accentHex: "#C87B2D",
  imageUrl: "",
  pairing: "Cardamom Arabic qahwa",
  story: "",
  sortOrder: 50,
};

const EMPTY_GIFT: GiftPresetRecord = {
  id: "",
  name: "",
  subtitle: "",
  slots: 4,
  defaultIds: ["ajwa", "medjool", "sukkari", "sagai"],
  samplePriceBdt: 2500,
  stockQty: 15,
  imageUrl: "",
  isActive: true,
  sortOrder: 10,
};

export function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<{
    email: string;
    displayName: string;
    role: string;
  } | null>(null);

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaReset, setRecaptchaReset] = useState(0);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Data state
  const [tab, setTab] = useState<TabId>("overview");
  const [toast, setToast] = useState("");
  const [loadingData, setLoadingData] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>("All");
  const [orderSearch, setOrderSearch] = useState("");

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [flavorInput, setFlavorInput] = useState("");

  const [gifts, setGifts] = useState<GiftPresetRecord[]>([]);
  const [editingGift, setEditingGift] = useState<GiftPresetRecord | null>(null);
  const [isNewGift, setIsNewGift] = useState(false);

  const [regions, setRegions] = useState<OasisRegionRecord[]>([]);
  const [editingRegion, setEditingRegion] = useState<OasisRegionRecord | null>(null);

  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount_type: "fixed" as "fixed" | "percent",
    discount_value: 200,
    min_order_bdt: 1000,
    max_discount_bdt: "",
    usage_limit: "",
    description: "",
  });

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [analyticsTotals, setAnalyticsTotals] = useState({
    totalViews: 0,
    todayViews: 0,
    totalWhatsappClicks: 0,
    totalTrackedOrders: 0,
  });
  const [analyticsRows, setAnalyticsRows] = useState<AnalyticsRow[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordR, prodR, giftR, regR, coupR, setR, anaR] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/products?all=1"),
        fetch("/api/gifts?all=1"),
        fetch("/api/regions"),
        fetch("/api/coupons"),
        fetch("/api/settings"),
        fetch("/api/analytics"),
      ]);
      const [ord, prod, gift, reg, coup, setD, ana] = await Promise.all([
        ordR.json(),
        prodR.json(),
        giftR.json(),
        regR.json(),
        coupR.json(),
        setR.json(),
        anaR.json(),
      ]);
      if (ord.success) setOrders(ord.orders || []);
      if (prod.success) setProducts(prod.products || []);
      if (gift.success) setGifts(gift.gifts || []);
      if (reg.success) setRegions(reg.regions || []);
      if (coup.success) setCoupons(coup.coupons || []);
      if (setD.settings) setSettings(setD.settings);
      if (ana.success) {
        setAnalyticsTotals(ana.totals);
        setAnalyticsRows(ana.rows || []);
      }
    } catch {
      notify("Failed to load some records.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.admin) {
          setAdminUser(d.admin);
          loadAll();
        }
      })
      .finally(() => setAuthChecked(true));
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      setLoginError('Please complete the "I\'m not a robot" check.');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, recaptchaToken }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.error || "Sign-in failed.");
        setRecaptchaToken("");
        setRecaptchaReset((n) => n + 1);
        return;
      }
      setAdminUser(data.admin);
      setPassword("");
      setRecaptchaToken("");
      loadAll();
    } catch {
      setLoginError("Unable to reach authentication service.");
      setRecaptchaToken("");
      setRecaptchaReset((n) => n + 1);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdminUser(null);
    setOrders([]);
  };

  const uploadMediaFile = async (
    file: File,
    folder: string
  ): Promise<string | null> => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || "Upload failed");
        return null;
      }
      notify(
        data.provider === "cloudinary"
          ? "Image uploaded to Cloudinary CDN!"
          : "Image uploaded to Supabase Storage!"
      );
      return data.url as string;
    } catch {
      notify("Image upload failed.");
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  // --- Orders actions ---
  const handleOrderStatus = async (id: string, orderStatus: OrderStatus) => {
    const res = await fetch("/api/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, orderStatus }),
    });
    const data = await res.json();
    if (data.success) {
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      notify(`Order updated to ${orderStatus}`);
    } else {
      notify(data.error || "Could not update order");
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm("Permanently delete this order record?")) return;
    const res = await fetch(`/api/orders?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      notify("Order deleted");
    }
  };

  const exportOrdersCsv = () => {
    const header = [
      "OrderNumber",
      "Date",
      "Customer",
      "Phone",
      "District",
      "Address",
      "Status",
      "Payment",
      "TotalBDT",
      "Items",
    ];
    const lines = orders.map((o) =>
      [
        o.order_number,
        o.created_at,
        o.customer_name,
        o.customer_phone,
        o.district,
        (o.address || "").replaceAll('"', '""'),
        o.order_status,
        o.payment_method,
        o.total_bdt,
        (o.items || []).map((i) => `${i.name} x${i.qty}`).join(" | "),
      ]
        .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `muslim-corner-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Product actions ---
  const openEditProduct = (p: ProductRecord) => {
    setEditingProduct({ ...p });
    setFlavorInput((p.flavorNotes || []).join(", "));
    setIsNewProduct(false);
  };

  const openNewProduct = () => {
    setEditingProduct({ ...EMPTY_PRODUCT, sortOrder: products.length + 1 });
    setFlavorInput("Caramel, Wild Honey");
    setIsNewProduct(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const payload = {
      ...editingProduct,
      flavorNotes: flavorInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      badge: editingProduct.badge?.trim() || null,
      imageUrl: editingProduct.imageUrl?.trim() || null,
    };
    const res = await fetch("/api/products", {
      method: isNewProduct ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Save failed");
      return;
    }
    if (isNewProduct) {
      setProducts((prev) => [...prev, data.product]);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === data.product.id ? data.product : p))
      );
    }
    setEditingProduct(null);
    notify(isNewProduct ? "Variety added!" : "Variety updated!");
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(`Delete variety "${id}" permanently?`)) return;
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify("Variety deleted");
    }
  };

  const moveProduct = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= products.length) return;
    const copy = [...products];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setProducts(copy);
    await fetch("/api/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: copy.map((p) => p.id) }),
    });
    notify("Display order saved");
  };

  // --- Gift box & Region actions ---
  const handleSaveGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGift) return;
    const res = await fetch("/api/gifts", {
      method: isNewGift ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editingGift,
        imageUrl: editingGift.imageUrl?.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Gift save failed");
      return;
    }
    setGifts((prev) =>
      isNewGift
        ? [...prev, data.gift]
        : prev.map((g) => (g.id === data.gift.id ? data.gift : g))
    );
    setEditingGift(null);
    notify("Gift box saved!");
  };

  const handleDeleteGift = async (id: string) => {
    if (!confirm(`Delete gift box "${id}"?`)) return;
    const res = await fetch(`/api/gifts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setGifts((prev) => prev.filter((g) => g.id !== id));
      notify("Gift box deleted");
    }
  };

  const handleSaveRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRegion) return;
    const res = await fetch("/api/regions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editingRegion,
        imageUrl: editingRegion.imageUrl?.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Region save failed");
      return;
    }
    setRegions((prev) =>
      prev.map((r) => (r.id === data.region.id ? data.region : r))
    );
    setEditingRegion(null);
    notify("Oasis region updated!");
  };

  // --- Coupon actions ---
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCoupon.code.toUpperCase(),
        discount_type: newCoupon.discount_type,
        discount_value: Number(newCoupon.discount_value),
        min_order_bdt: Number(newCoupon.min_order_bdt || 0),
        max_discount_bdt: newCoupon.max_discount_bdt
          ? Number(newCoupon.max_discount_bdt)
          : null,
        usage_limit: newCoupon.usage_limit ? Number(newCoupon.usage_limit) : null,
        description: newCoupon.description,
        is_active: true,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Coupon creation failed");
      return;
    }
    setCoupons((prev) => [data.coupon, ...prev]);
    setNewCoupon({
      code: "",
      discount_type: "fixed",
      discount_value: 200,
      min_order_bdt: 1000,
      max_discount_bdt: "",
      usage_limit: "",
      description: "",
    });
    notify("Coupon created!");
  };

  const toggleCoupon = async (c: CouponRecord) => {
    const res = await fetch("/api/coupons", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...c, is_active: !c.is_active }),
    });
    const data = await res.json();
    if (data.success) {
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? data.coupon : x)));
      notify(`Coupon ${data.coupon.is_active ? "activated" : "paused"}`);
    }
  };

  const deleteCoupon = async (id: number) => {
    if (!confirm("Delete this coupon?")) return;
    const res = await fetch(`/api/coupons?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      notify("Coupon deleted");
    }
  };

  // --- Settings save ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Settings save failed");
      return;
    }
    setSettings(data.settings);
    notify("Storefront & WhatsApp settings saved!");
  };

  // --- Backup Restore ---
  const handleRestoreFile = async (file: File) => {
    if (
      !confirm(
        "Restore this JSON backup into the connected Supabase database? Matching records will be updated/upserted."
      )
    )
      return;
    setRestoringBackup(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/admin/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || "Restore failed");
        return;
      }
      notify("Backup restored cleanly!");
      loadAll();
    } catch {
      notify("Invalid JSON backup file.");
    } finally {
      setRestoringBackup(false);
    }
  };

  // Metrics
  const totalRevenue = orders
    .filter((o) => o.order_status !== "Cancelled")
    .reduce((s, o) => s + Number(o.total_bdt || 0), 0);
  const pendingCount = orders.filter((o) => o.order_status === "Pending").length;
  const lowStock = products.filter((p) => p.stockQty <= 10);

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderFilter === "All" || o.order_status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] flex items-center justify-center font-ui text-sm">
        Checking session...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-8 space-y-6 soft-oasis-shadow">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl sm:text-4xl">Muslim Corner</h1>
            <p className="font-ui text-xs font-semibold text-[#7C4227]">
              Admin &amp; Inventory Console
            </p>
            <p className="font-ui text-xs text-[#583F2F]">
              Sign in with your Supabase Auth account registered in <code className="bg-[#DFCEB4] px-1 rounded">mc_admin_users</code>.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 font-ui text-sm">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#583F2F]">Admin Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#583F2F]">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 focus:outline-none focus:border-[#7C4227]"
              />
            </label>

            <RecaptchaBox
              siteKey={RECAPTCHA_SITE_KEY}
              resetKey={recaptchaReset}
              onChange={setRecaptchaToken}
            />

            {loginError && (
              <div className="p-3 rounded-xl bg-[#7C4227]/12 border border-[#7C4227]/35 text-xs text-[#5B2714]">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-semibold transition"
            >
              {loggingIn ? "Signing in..." : "Sign In to Console"}
            </button>
          </form>

          <div className="text-center">
            <Link href="/" className="font-ui text-xs underline text-[#583F2F]">
              Return to storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: TabId; label: string; Icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    { id: "orders", label: `Orders (${orders.length})`, Icon: ShoppingBag },
    { id: "products", label: `Dates (${products.length})`, Icon: Package },
    { id: "gifts", label: "Gifts & Oases", Icon: Gift },
    { id: "coupons", label: `Coupons (${coupons.length})`, Icon: Ticket },
    { id: "settings", label: "WhatsApp & Settings", Icon: Settings },
    { id: "backup", label: "Backup & Recovery", Icon: Database },
  ];

  return (
    <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain font-ui">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#291B14] text-[#EFE3CE] border-b border-[#B88B4A]/35 px-5 sm:px-8 h-16 flex items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="p-2 rounded-full border border-[#B88B4A]/40 hover:bg-[#3A251A]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-display text-2xl leading-none truncate">Muslim Corner</span>
          <span className="hidden sm:inline text-xs text-[#DC9B48]">Admin</span>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-full border border-[#B88B4A]/40 hover:bg-[#3A251A] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <span className="hidden md:inline text-[#CDB99C]">{adminUser.email}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-full bg-[#7C4227] hover:bg-[#934E2E] text-[#EFE3CE] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#291B14] text-[#EFE3CE] border border-[#B88B4A] text-xs font-semibold soft-oasis-shadow print:hidden">
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Tabs */}
        <nav className="flex flex-wrap gap-2 print:hidden">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                  active
                    ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                    : "bg-[#F4EBD9] text-[#583F2F] border-[#8B6441]/30 hover:border-[#2D1C14]"
                }`}
              >
                <t.Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Revenue", val: `৳${totalRevenue.toLocaleString()}` },
                { label: "Pending Orders", val: pendingCount },
                { label: "Active Varieties", val: products.filter((p) => p.isActive).length },
                { label: "WhatsApp Clicks", val: analyticsTotals.totalWhatsappClicks },
                { label: "Total Orders", val: orders.length },
                { label: "Today Views", val: analyticsTotals.todayViews },
                { label: "All-Time Views", val: analyticsTotals.totalViews },
                { label: "Low Stock (≤10)", val: lowStock.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-1"
                >
                  <div className="text-xs text-[#583F2F]">{stat.label}</div>
                  <div className="font-serif font-semibold text-2xl sm:text-3xl tabular-nums">
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>

            {lowStock.length > 0 && (
              <div className="rounded-2xl border border-[#7C4227]/40 bg-[#DFCEB4] p-5 space-y-2">
                <div className="font-semibold text-sm text-[#7C4227]">Low Stock Watch</div>
                <div className="flex flex-wrap gap-2">
                  {lowStock.map((p) => (
                    <span
                      key={p.id}
                      className="px-3 py-1 rounded-full bg-[#F4EBD9] border border-[#7C4227]/30 text-xs font-semibold"
                    >
                      {p.name}: {p.stockQty} left
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif font-semibold text-xl">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="text-xs font-semibold underline text-[#7C4227]"
                >
                  Manage All
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-xs text-[#583F2F] py-4">
                  No orders yet. Place a test order from /checkout to see it here!
                </p>
              ) : (
                <div className="divide-y divide-[#B88B4A]/25 text-xs">
                  {orders.slice(0, 6).map((o) => (
                    <div key={o.order_number} className="py-2.5 flex flex-wrap justify-between gap-2">
                      <div>
                        <strong>{o.order_number}</strong> · {o.customer_name} ({o.district})
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="px-2 py-0.5 rounded-full bg-[#DFCEB4] font-semibold">
                          {o.order_status}
                        </span>
                        <strong>৳{Number(o.total_bdt).toLocaleString()}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {tab === "orders" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {["All", ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      orderFilter === st
                        ? "bg-[#3C4A33] text-[#EFE3CE] border-[#3C4A33]"
                        : "bg-[#F4EBD9] border-[#8B6441]/30"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search name, phone, order #..."
                  className="px-3.5 py-2 rounded-full bg-[#F4EBD9] border border-[#8B6441]/35 text-xs"
                />
                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="px-3.5 py-2 rounded-full bg-[#2D1C14] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-10 text-center text-sm text-[#583F2F]">
                No matching orders.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((o) => (
                  <div
                    key={o.order_number}
                    className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-serif font-semibold text-xl">
                          {o.order_number} · {o.customer_name}
                        </div>
                        <div className="text-xs text-[#583F2F]">
                          {o.customer_phone} · {o.address}, {o.district}
                          {o.thana ? ` (${o.thana})` : ""} · {new Date(o.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-bold text-lg text-[#7C4227]">
                          ৳{Number(o.total_bdt).toLocaleString()}
                        </div>
                        <div className="text-xs text-[#583F2F]">
                          {o.payment_method}
                          {o.transaction_id ? ` · ${o.transaction_id}` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#EDE3D0] p-3 text-xs space-y-1">
                      {(o.items || []).map((it, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {it.name} ×{it.qty} ({it.subtitle})
                          </span>
                          <span className="tabular-nums font-semibold">
                            ৳{Number(it.line_total_bdt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                      {o.coupon_code && (
                        <div className="text-[#3C4A33] font-semibold">
                          Coupon {o.coupon_code}: -৳{Number(o.discount_bdt).toLocaleString()}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          o.id && handleOrderStatus(o.id, e.target.value as OrderStatus)
                        }
                        className="px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/40 text-xs font-semibold"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openWhatsAppUrl(buildAdminReplyWhatsAppUrl(o))}
                          className="px-3.5 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Customer
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-3 py-2 rounded-full border border-[#8B6441]/35 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                        {o.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(o.id!)}
                            className="p-2 rounded-full hover:bg-[#7C4227]/15 text-[#7C4227]"
                            aria-label="Delete order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS / DATES CRUD */}
        {tab === "products" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif font-semibold text-2xl">Curated Date Varieties</h2>
              <button
                type="button"
                onClick={openNewProduct}
                className="px-4 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Date Variety
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {products.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex items-start gap-4"
                >
                  <div className="w-20 h-20 rounded-xl bg-[#DFCEB4] overflow-hidden shrink-0 flex items-center justify-center border border-[#8B6441]/25">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <span
                        className="w-9 h-12 rounded-full"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${p.highlightHex}, ${p.skinHex})`,
                        }}
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-serif font-semibold text-lg truncate">{p.name}</div>
                      <span className="font-bold text-sm tabular-nums text-[#7C4227]">
                        ৳{p.samplePriceBdt.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-[#583F2F]">
                      {p.origin} · {p.packWeight} · Stock: <strong>{p.stockQty}</strong> ·{" "}
                      {p.isActive ? "Active" : "Hidden"}
                    </div>

                    <div className="flex items-center gap-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="px-3 py-1.5 rounded-full bg-[#2D1C14] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveProduct(idx, -1)}
                        className="p-1.5 rounded-full border border-[#8B6441]/30 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === products.length - 1}
                        onClick={() => moveProduct(idx, 1)}
                        className="p-1.5 rounded-full border border-[#8B6441]/30 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 ml-auto rounded-full hover:bg-[#7C4227]/15 text-[#7C4227]"
                        aria-label="Delete variety"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: GIFTS & OASIS REGIONS */}
        {tab === "gifts" && (
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif font-semibold text-2xl">Keepsake Gift Boxes</h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGift({ ...EMPTY_GIFT, sortOrder: gifts.length + 1 });
                    setIsNewGift(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Gift Box
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gifts.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 flex justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-serif font-semibold text-xl">{g.name}</div>
                      <div className="text-xs text-[#583F2F]">{g.subtitle}</div>
                      <div className="text-xs font-semibold text-[#7C4227] tabular-nums">
                        ৳{g.samplePriceBdt.toLocaleString()} · {g.slots} slots · Stock: {g.stockQty}
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGift({ ...g });
                          setIsNewGift(false);
                        }}
                        className="p-2 rounded-full bg-[#2D1C14] text-[#EFE3CE]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGift(g.id)}
                        className="p-2 rounded-full hover:bg-[#7C4227]/15 text-[#7C4227]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-serif font-semibold text-2xl flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#7C4227]" />
                Arabian Oasis Regions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {regions.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 flex justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-serif font-semibold text-xl">{r.name}</div>
                      <div className="text-xs text-[#583F2F]">{r.subtitle}</div>
                      <div className="text-xs text-[#7C4227]">{r.annualYield}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingRegion({ ...r })}
                      className="p-2 h-fit rounded-full bg-[#2D1C14] text-[#EFE3CE]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: COUPONS */}
        {tab === "coupons" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCoupon}
              className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="CODE (e.g. EID300)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 uppercase"
              />
              <select
                value={newCoupon.discount_type}
                onChange={(e) =>
                  setNewCoupon({
                    ...newCoupon,
                    discount_type: e.target.value as "fixed" | "percent",
                  })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              >
                <option value="fixed">Fixed (৳)</option>
                <option value="percent">Percent (%)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Discount value"
                value={newCoupon.discount_value}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discount_value: Number(e.target.value) })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="number"
                min={0}
                placeholder="Min order (৳)"
                value={newCoupon.min_order_bdt}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, min_order_bdt: Number(e.target.value) })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Description"
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                className="col-span-2 md:col-span-3 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Coupon
              </button>
            </form>

            <div className="space-y-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <strong className="text-sm">{c.code}</strong> ·{" "}
                    {c.discount_type === "fixed"
                      ? `৳${c.discount_value} off`
                      : `${c.discount_value}% off`}{" "}
                    (min ৳{c.min_order_bdt}) · Used: {c.used_count}
                    {c.usage_limit ? ` / ${c.usage_limit}` : ""}
                    {c.description && <div className="text-[#583F2F] mt-0.5">{c.description}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c)}
                      className={`px-3 py-1.5 rounded-full font-semibold ${
                        c.is_active
                          ? "bg-[#3C4A33] text-[#EFE3CE]"
                          : "bg-[#DFCEB4] text-[#583F2F]"
                      }`}
                    >
                      {c.is_active ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="p-1.5 rounded-full hover:bg-[#7C4227]/15 text-[#7C4227]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: SETTINGS */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 sm:p-8 space-y-6 text-xs"
          >
            <h2 className="font-serif font-semibold text-2xl">WhatsApp, Shipping &amp; Store Settings</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">WhatsApp Order Number *</span>
                <input
                  type="text"
                  required
                  value={settings.whatsapp_number}
                  onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                  placeholder="+8801700000000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Brand Name</span>
                <input
                  type="text"
                  value={settings.brand_name}
                  onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">bKash Number</span>
                <input
                  type="text"
                  value={settings.bkash_number}
                  onChange={(e) => setSettings({ ...settings, bkash_number: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Nagad Number</span>
                <input
                  type="text"
                  value={settings.nagad_number}
                  onChange={(e) => setSettings({ ...settings, nagad_number: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Rocket Number</span>
                <input
                  type="text"
                  value={settings.rocket_number}
                  onChange={(e) => setSettings({ ...settings, rocket_number: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Free Shipping Threshold (৳)</span>
                <input
                  type="number"
                  min={0}
                  value={settings.free_shipping_threshold}
                  onChange={(e) =>
                    setSettings({ ...settings, free_shipping_threshold: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Delivery Charge — Dhaka (৳)</span>
                <input
                  type="number"
                  min={0}
                  value={settings.delivery_charge_dhaka}
                  onChange={(e) =>
                    setSettings({ ...settings, delivery_charge_dhaka: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Delivery Charge — Outside Dhaka (৳)</span>
                <input
                  type="number"
                  min={0}
                  value={settings.delivery_charge_outside}
                  onChange={(e) =>
                    setSettings({ ...settings, delivery_charge_outside: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-[#B88B4A]/30 space-y-3">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.show_announcement}
                  onChange={(e) =>
                    setSettings({ ...settings, show_announcement: e.target.checked })
                  }
                />
                Show top announcement banner on storefront
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Announcement (English)"
                  value={settings.announcement_text_en}
                  onChange={(e) =>
                    setSettings({ ...settings, announcement_text_en: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Announcement (Bangla)"
                  value={settings.announcement_text_bn}
                  onChange={(e) =>
                    setSettings({ ...settings, announcement_text_bn: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Stock urgency note (optional)"
                  value={settings.stock_urgency_text}
                  onChange={(e) =>
                    setSettings({ ...settings, stock_urgency_text: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Footer address"
                  value={settings.footer_address}
                  onChange={(e) => setSettings({ ...settings, footer_address: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Footer phone (optional)"
                  value={settings.footer_phone}
                  onChange={(e) => setSettings({ ...settings, footer_phone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="email"
                  placeholder="Footer email (optional)"
                  value={settings.footer_email}
                  onChange={(e) => setSettings({ ...settings, footer_email: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Footer copyright text"
                  value={settings.footer_copyright}
                  onChange={(e) => setSettings({ ...settings, footer_copyright: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="url"
                  placeholder="Facebook Page URL (optional)"
                  value={settings.facebook_page_url}
                  onChange={(e) => setSettings({ ...settings, facebook_page_url: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="url"
                  placeholder="Instagram URL (optional)"
                  value={settings.instagram_url}
                  onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="Facebook Pixel ID (optional)"
                  value={settings.facebook_pixel_id}
                  onChange={(e) =>
                    setSettings({ ...settings, facebook_pixel_id: e.target.value })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <input
                  type="text"
                  placeholder="TikTok Pixel ID (optional)"
                  value={settings.tiktok_pixel_id}
                  onChange={(e) => setSettings({ ...settings, tiktok_pixel_id: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] text-sm font-semibold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save All Settings
            </button>
          </form>
        )}

        {/* TAB 7: BACKUP & DISASTER RECOVERY */}
        {tab === "backup" && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#B88B4A]/40 bg-[#F4EBD9] p-6 sm:p-8 space-y-5">
              <h2 className="font-serif font-semibold text-2xl">Zero-Lock-In Backup &amp; Recovery</h2>
              <p className="text-sm text-[#583F2F] max-w-2xl leading-relaxed">
                Download a complete portable JSON snapshot of all products, gift boxes, oasis regions, coupons, orders, settings, and analytics. If you ever lose access to this Supabase project or move accounts, create a new Supabase project, run <code className="bg-[#DFCEB4] px-1 rounded">supabase/001_schema.sql</code>, update two env vars, and upload this file below to restore everything cleanly.
              </p>

              <div className="flex flex-wrap gap-3">
                <a
                  href="/api/admin/backup"
                  className="px-5 py-3 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Full JSON Backup
                </a>

                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="px-5 py-3 rounded-full bg-[#2D1C14] hover:bg-[#462B1F] text-[#EFE3CE] text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export Orders CSV
                </button>

                <label className="px-5 py-3 rounded-full border border-[#8B6441]/50 hover:bg-[#DFCEB4] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {restoringBackup ? "Restoring..." : "Restore JSON Backup"}
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    disabled={restoringBackup}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleRestoreFile(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            {analyticsRows.length > 0 && (
              <div className="rounded-3xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 space-y-3">
                <h3 className="font-serif font-semibold text-xl">Recent Daily Analytics</h3>
                <div className="divide-y divide-[#B88B4A]/25 text-xs tabular-nums">
                  {analyticsRows.slice(0, 14).map((r) => (
                    <div key={r.date} className="py-2 flex justify-between">
                      <strong>{r.date}</strong>
                      <span>
                        Views: {r.page_views} · WhatsApp: {r.whatsapp_clicks} · Orders:{" "}
                        {r.orders_count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Product Edit Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#1E130D]/72 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 sm:p-8 space-y-4 text-xs"
          >
            <h3 className="font-serif font-semibold text-2xl">
              {isNewProduct ? "Add Date Variety" : `Edit ${editingProduct.name}`}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                disabled={!isNewProduct}
                placeholder="Slug ID (e.g. barhi-gold)"
                value={editingProduct.id}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, id: e.target.value.toLowerCase() })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 disabled:opacity-60"
              />
              <input
                type="text"
                required
                placeholder="Name"
                value={editingProduct.name}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Arabic label"
                value={editingProduct.arabic}
                onChange={(e) => setEditingProduct({ ...editingProduct, arabic: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                required
                placeholder="Origin"
                value={editingProduct.origin}
                onChange={(e) => setEditingProduct({ ...editingProduct, origin: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <select
                value={editingProduct.category}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    category: e.target.value as ProductRecord["category"],
                  })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              >
                <option value="sacred">Madinah Origins (sacred)</option>
                <option value="royal">Royal Table (royal)</option>
                <option value="soft">Soft &amp; Melting (soft)</option>
                <option value="everyday">Everyday (everyday)</option>
              </select>
              <select
                value={editingProduct.ripeness}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    ripeness: e.target.value as ProductRecord["ripeness"],
                  })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              >
                <option value="Khalal">Khalal</option>
                <option value="Rutab">Rutab</option>
                <option value="Tamr">Tamr</option>
              </select>
              <input
                type="number"
                required
                min={0}
                placeholder="Price (৳)"
                value={editingProduct.samplePriceBdt}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, samplePriceBdt: Number(e.target.value) })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Stock Qty"
                value={editingProduct.stockQty}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, stockQty: Number(e.target.value) })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Pack weight (500 g)"
                value={editingProduct.packWeight}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, packWeight: e.target.value })
                }
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Badge (optional)"
                value={editingProduct.badge || ""}
                onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Flavor notes (comma separated)"
                value={flavorInput}
                onChange={(e) => setFlavorInput(e.target.value)}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Texture"
                value={editingProduct.texture}
                onChange={(e) => setEditingProduct({ ...editingProduct, texture: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Suggested pairing"
                value={editingProduct.pairing}
                onChange={(e) => setEditingProduct({ ...editingProduct, pairing: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <textarea
                rows={2}
                placeholder="Editorial tasting story..."
                value={editingProduct.story}
                onChange={(e) => setEditingProduct({ ...editingProduct, story: e.target.value })}
                className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  placeholder="Image URL (or upload below)"
                  value={editingProduct.imageUrl || ""}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                  }
                  className="flex-1 min-w-[200px] px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
                <label className="px-4 py-2.5 rounded-xl bg-[#2D1C14] text-[#EFE3CE] font-semibold cursor-pointer">
                  {uploadingImage ? "Uploading..." : "Upload Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadMediaFile(f, "varieties");
                      if (url) setEditingProduct({ ...editingProduct, imageUrl: url });
                    }}
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={editingProduct.isActive}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, isActive: e.target.checked })
                  }
                />
                Active (visible on storefront)
              </label>
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={editingProduct.isFeatured}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })
                  }
                />
                Featured harvest
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2.5 rounded-full border border-[#8B6441]/40"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold"
              >
                Save Variety
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Gift Box Modal */}
      {editingGift && (
        <div
          className="fixed inset-0 z-50 bg-[#1E130D]/72 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingGift(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveGift}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 space-y-3 text-xs"
          >
            <h3 className="font-serif font-semibold text-2xl">
              {isNewGift ? "Add Gift Box" : `Edit ${editingGift.name}`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                disabled={!isNewGift}
                placeholder="Slug ID (e.g. eid-royal)"
                value={editingGift.id}
                onChange={(e) =>
                  setEditingGift({ ...editingGift, id: e.target.value.toLowerCase() })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 disabled:opacity-60"
              />
              <input
                type="number"
                min={0}
                placeholder="Sort Order"
                value={editingGift.sortOrder}
                onChange={(e) =>
                  setEditingGift({ ...editingGift, sortOrder: Number(e.target.value) })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Gift Box Name (English)"
                value={editingGift.name}
                onChange={(e) => setEditingGift({ ...editingGift, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Gift Box Name (Bangla)"
                value={editingGift.nameBn || ""}
                onChange={(e) => setEditingGift({ ...editingGift, nameBn: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
              />
            </div>
            <input
              type="text"
              placeholder="Subtitle / Description"
              value={editingGift.subtitle}
              onChange={(e) => setEditingGift({ ...editingGift, subtitle: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
            />
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Price (৳)</span>
                <input
                  type="number"
                  min={0}
                  value={editingGift.samplePriceBdt}
                  onChange={(e) =>
                    setEditingGift({ ...editingGift, samplePriceBdt: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Slots</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editingGift.slots}
                  onChange={(e) => setEditingGift({ ...editingGift, slots: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Stock</span>
                <input
                  type="number"
                  min={0}
                  value={editingGift.stockQty}
                  onChange={(e) =>
                    setEditingGift({ ...editingGift, stockQty: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
            </div>
            <div className="space-y-1.5">
              <span className="font-semibold text-[#583F2F] block">Included Date Varieties</span>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30">
                {products.map((prod) => {
                  const checked = editingGift.defaultIds.includes(prod.id);
                  return (
                    <label
                      key={prod.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border cursor-pointer ${
                        checked
                          ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                          : "bg-[#F4EBD9] border-[#8B6441]/35"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        className="sr-only"
                        onChange={() => {
                          const next = checked
                            ? editingGift.defaultIds.filter((id) => id !== prod.id)
                            : [...editingGift.defaultIds, prod.id];
                          setEditingGift({ ...editingGift, defaultIds: next });
                        }}
                      />
                      <span>{prod.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Custom box tray image URL (optional)"
                value={editingGift.imageUrl || ""}
                onChange={(e) => setEditingGift({ ...editingGift, imageUrl: e.target.value })}
                className="flex-1 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <label className="px-3.5 py-2.5 rounded-xl bg-[#2D1C14] text-[#EFE3CE] font-semibold cursor-pointer">
                {uploadingImage ? "..." : "Upload Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f, "gifts");
                    if (url) setEditingGift({ ...editingGift, imageUrl: url });
                  }}
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editingGift.isActive}
                onChange={(e) => setEditingGift({ ...editingGift, isActive: e.target.checked })}
              />
              Active (visible in gifting section)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGift(null)}
                className="px-4 py-2 rounded-full border border-[#8B6441]/40"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold"
              >
                Save Gift Box
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Region Edit Modal */}
      {editingRegion && (
        <div
          className="fixed inset-0 z-50 bg-[#1E130D]/72 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingRegion(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveRegion}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 space-y-3 text-xs"
          >
            <h3 className="font-serif font-semibold text-2xl">Edit {editingRegion.name}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Region Name"
                value={editingRegion.name}
                onChange={(e) => setEditingRegion({ ...editingRegion, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={editingRegion.subtitle}
                onChange={(e) => setEditingRegion({ ...editingRegion, subtitle: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Region story"
              value={editingRegion.story}
              onChange={(e) => setEditingRegion({ ...editingRegion, story: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Coordinates"
                value={editingRegion.coordinates}
                onChange={(e) => setEditingRegion({ ...editingRegion, coordinates: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Elevation note"
                value={editingRegion.elevationNote}
                onChange={(e) => setEditingRegion({ ...editingRegion, elevationNote: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Harvest window"
                value={editingRegion.harvestWindow}
                onChange={(e) => setEditingRegion({ ...editingRegion, harvestWindow: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <input
                type="text"
                placeholder="Annual yield"
                value={editingRegion.annualYield}
                onChange={(e) => setEditingRegion({ ...editingRegion, annualYield: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
            </div>
            <input
              type="text"
              placeholder="Soil description"
              value={editingRegion.soil}
              onChange={(e) => setEditingRegion({ ...editingRegion, soil: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
            />
            <input
              type="text"
              placeholder="Signature varieties (comma-separated)"
              value={(editingRegion.signatureVarieties || []).join(", ")}
              onChange={(e) =>
                setEditingRegion({
                  ...editingRegion,
                  signatureVarieties: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Image URL"
                value={editingRegion.imageUrl || ""}
                onChange={(e) => setEditingRegion({ ...editingRegion, imageUrl: e.target.value })}
                className="flex-1 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <label className="px-3.5 py-2.5 rounded-xl bg-[#2D1C14] text-[#EFE3CE] font-semibold cursor-pointer">
                {uploadingImage ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f, "regions");
                    if (url) setEditingRegion({ ...editingRegion, imageUrl: url });
                  }}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRegion(null)}
                className="px-4 py-2 rounded-full border border-[#8B6441]/40"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold"
              >
                Save Region
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
