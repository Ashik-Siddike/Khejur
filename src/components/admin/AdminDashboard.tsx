"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FolderTree,
  Gift,
  Images,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Ticket,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import type {
  AnalyticsRow,
  CategoryRecord,
  CouponRecord,
  GiftPresetRecord,
  OasisRegionRecord,
  OrderRecord,
  ProductRecord,
  SectionVisibility,
  StoreSettings,
} from "@/lib/types";
import { DEFAULT_SECTION_VISIBILITY, DEFAULT_STORE_SETTINGS } from "@/lib/types";
import { RecaptchaBox } from "@/components/admin/RecaptchaBox";
import { AdminCategoriesTab } from "@/components/admin/AdminCategoriesTab";
import { AdminProductModal } from "@/components/admin/AdminProductModal";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import { AdminCustomersTab } from "@/components/admin/AdminCustomersTab";

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";

type TabId =
  | "overview"
  | "orders"
  | "products"
  | "categories"
  | "customers"
  | "gifts"
  | "coupons"
  | "settings"
  | "backup";

const SECTION_LABELS: Array<{ key: keyof SectionVisibility; label: string; hint: string }> = [
  { key: "canopy", label: "Hero Date Palm", hint: "Opening 3D palm tree & bunch" },
  { key: "ripening", label: "200 Days Ripening", hint: "Scroll-scrubbed time-lapse video" },
  { key: "anatomy", label: "Four Crown Cultivars", hint: "Interactive 3D glass bowl showcase" },
  { key: "oasis", label: "Oasis Terroir Atlas", hint: "Al-Ula, Madinah, Qassim, Al-Ahsa" },
  { key: "heritage", label: "Revelation & Time", hint: "Quran, Sunnah & nutrition wisdom" },
  { key: "iftar", label: "Iftar Sofra & Timer", hint: "Live location Maghrib countdown" },
  { key: "collection", label: "Curated Collection", hint: "Shoppable date grid & variants" },
  { key: "pairing", label: "Pairing Finder", hint: "Taste-profile recommendation guide" },
  { key: "gifting", label: "Vessels of Karam", hint: "Keepsake gift boxes drawer" },
];

const EMPTY_PRODUCT: ProductRecord = {
  id: "",
  name: "",
  nameBn: "",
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
  originalPriceBdt: null,
  packWeight: "500 g",
  stockQty: 30,
  isActive: true,
  isFeatured: false,
  badge: "",
  skinHex: "#4D2212",
  highlightHex: "#8B4221",
  accentHex: "#C87B2D",
  imageUrl: "",
  galleryUrls: [],
  pairing: "Cardamom Arabic qahwa",
  story: "",
  storyBn: "",
  sortOrder: 50,
  categorySortOrder: 50,
  variants: [],
};

const EMPTY_GIFT: GiftPresetRecord = {
  id: "",
  name: "",
  nameBn: "",
  subtitle: "",
  slots: 4,
  defaultIds: ["ajwa", "medjool", "sukkari", "sagai"],
  samplePriceBdt: 2500,
  stockQty: 15,
  imageUrl: "",
  isActive: true,
  sortOrder: 10,
};

function getCouponBadge(c: CouponRecord): { label: string; cls: string } {
  if (!c.is_active) return { label: "Paused", cls: "bg-[#DFCEB4] text-[#583F2F]" };
  const now = Date.now();
  if (c.starts_at && new Date(c.starts_at).getTime() > now) {
    return { label: "Scheduled", cls: "bg-[#B88B4A]/25 text-[#6D4715]" };
  }
  if (c.expires_at && new Date(c.expires_at).getTime() < now) {
    return { label: "Expired", cls: "bg-[#7C4227] text-[#EFE3CE]" };
  }
  if (c.usage_limit && c.used_count >= c.usage_limit) {
    return { label: "Limit Hit", cls: "bg-[#7C4227]/80 text-[#EFE3CE]" };
  }
  return { label: "Active", cls: "bg-[#3C4A33] text-[#EFE3CE]" };
}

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
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [gifts, setGifts] = useState<GiftPresetRecord[]>([]);
  const [regions, setRegions] = useState<OasisRegionRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [analyticsTotals, setAnalyticsTotals] = useState({
    totalViews: 0,
    todayViews: 0,
    totalWhatsappClicks: 0,
    totalTrackedOrders: 0,
  });
  const [analyticsRows, setAnalyticsRows] = useState<AnalyticsRow[]>([]);

  // Products tab UI
  const [prodSearch, setProdSearch] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState("all");
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Gifts & regions UI
  const [editingGift, setEditingGift] = useState<GiftPresetRecord | null>(null);
  const [isNewGift, setIsNewGift] = useState(false);
  const [editingRegion, setEditingRegion] = useState<OasisRegionRecord | null>(null);

  // Coupon form UI
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discount_type: "fixed" as "fixed" | "percent",
    discount_value: 200,
    min_order_bdt: 1000,
    max_discount_bdt: "",
    usage_limit: "",
    starts_at: "",
    expires_at: "",
    description: "",
  });

  const [uploadingImage, setUploadingImage] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordR, prodR, catR, giftR, regR, coupR, setR, anaR] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/products?all=1"),
        fetch("/api/categories?all=1"),
        fetch("/api/gifts?all=1"),
        fetch("/api/regions"),
        fetch("/api/coupons"),
        fetch("/api/settings"),
        fetch("/api/analytics"),
      ]);
      const [ord, prod, cat, gift, reg, coup, setD, ana] = await Promise.all([
        ordR.json(),
        prodR.json(),
        catR.json(),
        giftR.json(),
        regR.json(),
        coupR.json(),
        setR.json(),
        anaR.json(),
      ]);
      if (ord.success) setOrders(ord.orders || []);
      if (prod.success) setProducts(prod.products || []);
      if (cat.success) setCategories(cat.categories || []);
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

  const uploadMediaFile = async (file: File, folder: string): Promise<string | null> => {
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
          ? "Uploaded to Cloudinary CDN!"
          : "Uploaded to Supabase Storage!"
      );
      return data.url as string;
    } catch {
      notify("Image upload failed.");
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  // --- Filtered & Ordered Products (Global vs Per-Category Ordering!) ---
  const displayedProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = prodCatFilter === "all" || p.category === prodCatFilter;
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
    if (prodCatFilter === "all") {
      return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [...list].sort(
      (a, b) => (a.categorySortOrder ?? a.sortOrder) - (b.categorySortOrder ?? b.sortOrder)
    );
  }, [products, prodCatFilter, prodSearch]);

  const moveProduct = async (idx: number, dir: -1 | 1) => {
    if (prodSearch.trim()) {
      notify("Clear search box before reordering.");
      return;
    }
    const target = idx + dir;
    if (target < 0 || target >= displayedProducts.length) return;
    const copy = [...displayedProducts];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const res = await fetch("/api/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        prodCatFilter === "all"
          ? { orderedIds: copy.map((p) => p.id) }
          : { orderedIds: copy.map((p) => p.id), category: prodCatFilter }
      ),
    });
    const data = await res.json();
    if (data.success && data.products) {
      setProducts(data.products);
      notify(
        prodCatFilter === "all"
          ? "Global product order saved!"
          : `Order saved inside "${prodCatFilter}"!`
      );
    }
  };

  const toggleProductActive = async (p: ProductRecord) => {
    const res = await fetch("/api/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...p, isActive: !p.isActive }),
    });
    const data = await res.json();
    if (data.success) {
      setProducts((prev) => prev.map((x) => (x.id === p.id ? data.product : x)));
      notify(data.product.isActive ? "Product visible!" : "Product hidden!");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm(`Delete product "${id}" and all its variants permanently?`)) return;
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify("Product deleted.");
    }
  };

  // --- Gifts & Regions ---
  const handleSaveGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGift) return;
    const res = await fetch("/api/gifts", {
      method: isNewGift ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...editingGift, imageUrl: editingGift.imageUrl?.trim() || null }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Gift save failed");
      return;
    }
    setGifts((prev) =>
      isNewGift ? [...prev, data.gift] : prev.map((g) => (g.id === data.gift.id ? data.gift : g))
    );
    setEditingGift(null);
    notify("Gift box saved!");
  };

  const handleDeleteGift = async (id: string) => {
    if (!confirm(`Delete gift box "${id}"?`)) return;
    const res = await fetch(`/api/gifts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setGifts((prev) => prev.filter((g) => g.id !== id));
      notify("Gift box deleted.");
    }
  };

  const handleSaveRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRegion) return;
    const res = await fetch("/api/regions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...editingRegion, imageUrl: editingRegion.imageUrl?.trim() || null }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Region save failed");
      return;
    }
    setRegions((prev) => prev.map((r) => (r.id === data.region.id ? data.region : r)));
    setEditingRegion(null);
    notify("Oasis region updated!");
  };

  // --- Coupons (with Start & Expiry Dates!) ---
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
        max_discount_bdt: newCoupon.max_discount_bdt ? Number(newCoupon.max_discount_bdt) : null,
        usage_limit: newCoupon.usage_limit ? Number(newCoupon.usage_limit) : null,
        starts_at: newCoupon.starts_at ? new Date(newCoupon.starts_at).toISOString() : null,
        expires_at: newCoupon.expires_at ? new Date(`${newCoupon.expires_at}T23:59:59Z`).toISOString() : null,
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
      starts_at: "",
      expires_at: "",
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
    notify("All storefront settings saved!");
  };

  const handleRestoreFile = async (file: File) => {
    if (!confirm("Restore this JSON backup into Supabase? Matching records will be updated.")) return;
    setRestoringBackup(true);
    try {
      const json = JSON.parse(await file.text());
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
      notify("Full backup restored cleanly!");
      loadAll();
    } catch {
      notify("Invalid JSON backup file.");
    } finally {
      setRestoringBackup(false);
    }
  };

  // Derived Metrics
  const lowThreshold = settings.low_stock_threshold ?? 10;
  const totalRevenue = orders
    .filter((o) => o.order_status !== "Cancelled")
    .reduce((s, o) => s + Number(o.total_bdt || 0), 0);
  const pendingCount = orders.filter((o) => o.order_status === "Pending").length;
  const verifyCount = orders.filter((o) => o.payment_status === "pending_verification").length;
  const lowStock = products.filter((p) => p.stockQty <= lowThreshold);
  const uniqueCustomers = new Set(
    orders.map((o) => (o.customer_phone || "").replace(/\D/g, "").slice(-10))
  ).size;
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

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
            <h1 className="font-display text-3xl sm:text-4xl">{settings.brand_name}</h1>
            <p className="font-ui text-xs font-semibold text-[#7C4227]">
              E-Commerce Admin &amp; Inventory Console
            </p>
            <p className="font-ui text-xs text-[#583F2F]">
              Sign in with your Supabase Auth account registered in{" "}
              <code className="bg-[#DFCEB4] px-1 rounded">mc_admin_users</code>.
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

  const navItems: Array<{ id: TabId; label: string; badge?: number; Icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    { id: "orders", label: "Orders", badge: verifyCount || pendingCount || undefined, Icon: ShoppingBag },
    { id: "products", label: `Products (${products.length})`, Icon: Package },
    { id: "categories", label: `Categories (${categories.length})`, Icon: FolderTree },
    { id: "customers", label: `Customers (${uniqueCustomers})`, Icon: Users },
    { id: "gifts", label: "Gifts & Oases", Icon: Gift },
    { id: "coupons", label: `Coupons (${coupons.length})`, Icon: Ticket },
    { id: "settings", label: "Store Settings", Icon: Settings },
    { id: "backup", label: "Backup & Restore", Icon: Database },
  ];

  const vis = settings.section_visibility ?? DEFAULT_SECTION_VISIBILITY;

  return (
    <div className="min-h-screen bg-[#EDE3D0] text-[#2D1C14] surface-grain font-ui">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#291B14] text-[#EFE3CE] border-b border-[#B88B4A]/35 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="p-2 rounded-full border border-[#B88B4A]/40 hover:bg-[#3A251A]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-display text-2xl leading-none truncate">{settings.brand_name}</span>
          <span className="hidden sm:inline text-xs text-[#DC9B48] font-semibold">Admin</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/"
            target="_blank"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#B88B4A]/35 hover:bg-[#3A251A]"
          >
            <Eye className="w-3.5 h-3.5" /> Storefront
          </Link>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-full border border-[#B88B4A]/40 hover:bg-[#3A251A] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-full bg-[#7C4227] hover:bg-[#934E2E] text-[#EFE3CE] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#291B14] text-[#EFE3CE] border border-[#B88B4A] text-xs font-semibold soft-oasis-shadow print:hidden">
          {toast}
        </div>
      )}

      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row gap-6 px-4 sm:px-8 py-6">
        {/* Desktop Sidebar / Mobile Scrollable Pill Nav */}
        <aside className="lg:w-60 shrink-0 print:hidden">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 lg:sticky lg:top-22">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold border transition text-left ${
                    active
                      ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                      : "bg-[#F4EBD9] text-[#583F2F] border-[#B88B4A]/25 hover:border-[#2D1C14]/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <item.Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#C87B2D] text-[#EFE3CE] tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* 1. OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif font-semibold text-3xl">Store Overview</h2>
                <p className="text-xs text-[#583F2F]">
                  Live metrics across orders, bKash verification, catalog, and visitor traffic.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Total Revenue", val: `৳${totalRevenue.toLocaleString()}` },
                  { label: "Pending Orders", val: pendingCount },
                  { label: "bKash / MFS To Verify", val: verifyCount, highlight: verifyCount > 0 },
                  { label: "Low Stock Items", val: lowStock.length, highlight: lowStock.length > 0 },
                  { label: "Active Products", val: products.filter((p) => p.isActive).length },
                  { label: "Unique Customers", val: uniqueCustomers },
                  { label: "Today Views", val: analyticsTotals.todayViews },
                  { label: "All-Time Views", val: analyticsTotals.totalViews },
                ].map((s) => (
                  <div
                    key={s.label}
                    className={`rounded-2xl border p-5 space-y-1 ${
                      s.highlight
                        ? "border-[#C87B2D] bg-[#DFCEB4]"
                        : "border-[#B88B4A]/35 bg-[#F4EBD9]"
                    }`}
                  >
                    <div className="text-xs text-[#583F2F]">{s.label}</div>
                    <div className="font-serif font-semibold text-2xl sm:text-3xl tabular-nums">
                      {s.val}
                    </div>
                  </div>
                ))}
              </div>

              {verifyCount > 0 && (
                <div className="rounded-2xl border border-[#C87B2D]/60 bg-[#DFCEB4] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span>
                    <strong>{verifyCount} order(s)</strong> have bKash/Nagad/Rocket TrxIDs waiting for verification.
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab("orders")}
                    className="px-4 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold"
                  >
                    Verify Payments
                  </button>
                </div>
              )}

              {lowStock.length > 0 && (
                <div className="rounded-2xl border border-[#7C4227]/40 bg-[#F4EBD9] p-5 space-y-2">
                  <div className="font-semibold text-sm text-[#7C4227]">
                    Low Stock Alerts (≤ {lowThreshold})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lowStock.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setIsNewProduct(false);
                        }}
                        className="px-3 py-1 rounded-full bg-[#EDE3D0] border border-[#7C4227]/30 text-xs font-semibold hover:bg-[#DFCEB4]"
                      >
                        {p.name}: {p.stockQty} left
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {analyticsRows.length > 0 && (
                <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-semibold text-xl">Recent Daily Traffic</h3>
                    <span className="text-xs text-[#583F2F]">
                      WhatsApp clicks: <strong>{analyticsTotals.totalWhatsappClicks}</strong>
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="border-b border-[#B88B4A]/25 text-[#583F2F]">
                        <tr>
                          <th className="py-2 pr-4">Date (UTC)</th>
                          <th className="py-2 px-4 text-right">Page Views</th>
                          <th className="py-2 px-4 text-right">WhatsApp Clicks</th>
                          <th className="py-2 pl-4 text-right">Orders</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#B88B4A]/15">
                        {analyticsRows.slice(0, 7).map((r) => (
                          <tr key={r.date}>
                            <td className="py-2 pr-4 font-medium">{r.date}</td>
                            <td className="py-2 px-4 text-right">{r.page_views}</td>
                            <td className="py-2 px-4 text-right">{r.whatsapp_clicks}</td>
                            <td className="py-2 pl-4 text-right font-semibold">{r.orders_count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. ORDERS & bKash */}
          {tab === "orders" && (
            <AdminOrdersTab
              orders={orders}
              brandName={settings.brand_name}
              onOrdersChange={(updater) => setOrders(updater)}
              notify={notify}
            />
          )}

          {/* 3. PRODUCTS (Global & Per-Category Ordering + Multi-Image + Variants) */}
          {tab === "products" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif font-semibold text-2xl">Products &amp; Ordering</h2>
                  <p className="text-xs text-[#583F2F]">
                    {prodCatFilter === "all"
                      ? "Reordering global display order (All Harvests view)."
                      : `Reordering products specifically inside "${catMap.get(prodCatFilter)?.nameEn || prodCatFilter}" category!`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct({
                      ...EMPTY_PRODUCT,
                      category: categories[0]?.id || "sacred",
                      sortOrder: products.length + 1,
                    });
                    setIsNewProduct(true);
                  }}
                  className="px-4 py-2.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-3.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#583F2F]" />
                  <input
                    type="text"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products by name or slug..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 text-xs"
                  />
                </div>
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 text-xs font-semibold"
                >
                  <option value="all">All Categories (Global Order)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Category: {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {displayedProducts.map((p, idx) => {
                  const cat = catMap.get(p.category);
                  const photoCount = (p.imageUrl ? 1 : 0) + (p.galleryUrls?.length || 0);
                  const varCount = p.variants?.length || 0;
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveProduct(idx, -1)}
                            className="p-1 rounded border border-[#8B6441]/30 disabled:opacity-30 hover:bg-[#DFCEB4]"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === displayedProducts.length - 1}
                            onClick={() => moveProduct(idx, 1)}
                            className="p-1 rounded border border-[#8B6441]/30 disabled:opacity-30 hover:bg-[#DFCEB4]"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-16 h-14 rounded-xl object-cover border border-[#8B6441]/25 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-16 h-14 rounded-xl border border-[#8B6441]/25 shrink-0"
                            style={{ backgroundColor: p.skinHex }}
                          />
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-serif font-semibold text-lg truncate">{p.name}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#DFCEB4] font-semibold">
                              {cat?.nameEn || p.category}
                            </span>
                            {!p.isActive && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#7C4227]/20 text-[#5B2714] font-semibold">
                                Hidden
                              </span>
                            )}
                            {p.stockQty <= lowThreshold && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#C87B2D] text-[#EFE3CE] font-semibold">
                                Low Stock
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-[#583F2F] mt-1 tabular-nums">
                            <span className="font-semibold text-[#7C4227]">৳{p.samplePriceBdt}</span>
                            <span>{p.packWeight}</span>
                            <span>Stock: {p.stockQty}</span>
                            <span className="inline-flex items-center gap-1">
                              <Layers className="w-3 h-3" /> {varCount} variants
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Images className="w-3 h-3" /> {photoCount} photos
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleProductActive(p)}
                          className="p-2 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                          title={p.isActive ? "Hide product" : "Show product"}
                        >
                          {p.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(p);
                            setIsNewProduct(false);
                          }}
                          className="px-3 py-2 rounded-xl bg-[#2D1C14] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-2 rounded-xl border border-[#7C4227]/35 text-[#7C4227] hover:bg-[#7C4227]/12"
                          title="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. CATEGORIES */}
          {tab === "categories" && (
            <AdminCategoriesTab
              categories={categories}
              products={products}
              onReload={loadAll}
              onUpload={uploadMediaFile}
              uploadingImage={uploadingImage}
              notify={notify}
            />
          )}

          {/* 5. CUSTOMERS */}
          {tab === "customers" && (
            <AdminCustomersTab orders={orders} brandName={settings.brand_name} />
          )}

          {/* 6. GIFTS & OASES */}
          {tab === "gifts" && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif font-semibold text-2xl">Keepsake Gift Boxes</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGift({ ...EMPTY_GIFT, sortOrder: gifts.length + 1 });
                      setIsNewGift(true);
                    }}
                    className="px-4 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Gift Box
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {gifts.map((g) => (
                    <div key={g.id} className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-serif font-semibold text-lg truncate">{g.name}</div>
                        <div className="text-xs text-[#583F2F] tabular-nums">
                          ৳{g.samplePriceBdt} · {g.slots} slots · Stock {g.stockQty}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGift({ ...g, imageUrl: g.imageUrl || "" });
                            setIsNewGift(false);
                          }}
                          className="p-2 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGift(g.id)}
                          className="p-2 rounded-xl border border-[#7C4227]/35 text-[#7C4227]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-serif font-semibold text-2xl flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#7C4227]" /> Oasis Regions
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {regions.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-serif font-semibold text-lg">{r.name}</div>
                        <div className="text-xs text-[#583F2F] truncate">{r.subtitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingRegion({ ...r, imageUrl: r.imageUrl || "" })}
                        className="px-3 py-2 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4] text-xs font-semibold"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. COUPONS (with Start & Expiry Dates!) */}
          {tab === "coupons" && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif font-semibold text-2xl">Coupons &amp; Discounts</h2>
                <p className="text-xs text-[#583F2F]">
                  Configure fixed or percentage promo codes with optional start date, expiry date, minimum spend, and usage cap.
                </p>
              </div>

              <form
                onSubmit={handleCreateCoupon}
                className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-4 text-xs"
              >
                <div className="font-semibold text-sm">Create New Coupon</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="CODE (e.g. EID2027)"
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 uppercase font-semibold"
                  />
                  <select
                    value={newCoupon.discount_type}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, discount_type: e.target.value as "fixed" | "percent" })
                    }
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  >
                    <option value="fixed">Fixed (৳)</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                  <input
                    type="number"
                    required
                    placeholder="Value"
                    value={newCoupon.discount_value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: Number(e.target.value || 0) })}
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Min Order (৳)"
                    value={newCoupon.min_order_bdt}
                    onChange={(e) => setNewCoupon({ ...newCoupon, min_order_bdt: Number(e.target.value || 0) })}
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Max Discount Cap (opt)"
                    value={newCoupon.max_discount_bdt}
                    onChange={(e) => setNewCoupon({ ...newCoupon, max_discount_bdt: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                  <input
                    type="number"
                    placeholder="Usage Limit (opt)"
                    value={newCoupon.usage_limit}
                    onChange={(e) => setNewCoupon({ ...newCoupon, usage_limit: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                  <label className="space-y-0.5 block">
                    <span className="text-[10px] opacity-70">Start Date (opt)</span>
                    <input
                      type="date"
                      value={newCoupon.starts_at}
                      onChange={(e) => setNewCoupon({ ...newCoupon, starts_at: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    />
                  </label>
                  <label className="space-y-0.5 block">
                    <span className="text-[10px] opacity-70">Expiry Date (opt)</span>
                    <input
                      type="date"
                      value={newCoupon.expires_at}
                      onChange={(e) => setNewCoupon({ ...newCoupon, expires_at: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    />
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Short description..."
                    value={newCoupon.description}
                    onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold"
                  >
                    Create Coupon
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {coupons.map((c) => {
                  const badge = getCouponBadge(c);
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif font-bold text-lg">{c.code}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <span className="font-semibold text-[#7C4227]">
                            {c.discount_type === "fixed" ? `৳${c.discount_value} off` : `${c.discount_value}% off`}
                          </span>
                        </div>
                        <div className="text-[#583F2F] tabular-nums">
                          Min ৳{c.min_order_bdt} · Used {c.used_count}
                          {c.usage_limit ? `/${c.usage_limit}` : ""}
                          {c.expires_at
                            ? ` · Expires ${new Date(c.expires_at).toLocaleDateString()}`
                            : " · No expiry"}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCoupon(c)}
                          className="px-3 py-1.5 rounded-xl border border-[#8B6441]/35 font-semibold"
                        >
                          {c.is_active ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCoupon(c.id)}
                          className="p-2 rounded-xl border border-[#7C4227]/35 text-[#7C4227]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. STORE SETTINGS (Dynamic Brand, Sections, Floating Date, Payments, Shipping) */}
          {tab === "settings" && (
            <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif font-semibold text-2xl">Store Settings</h2>
                  <p className="text-xs text-[#583F2F]">
                    Control site name, section visibility, floating 3D date, bKash/payment options, shipping, and SEO.
                  </p>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save All Settings
                </button>
              </div>

              {/* A. Storefront Sections & 3D Floating Date */}
              <section className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-4">
                <h3 className="font-serif font-semibold text-xl">Sections &amp; 3D Floating Date</h3>
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#DFCEB4] border border-[#B88B4A]/40 font-semibold cursor-pointer">
                  <div>
                    <div className="text-sm">Show Floating 3D Hero Date</div>
                    <div className="text-[11px] font-normal text-[#583F2F]">
                      Toggle the traveling 3D date that glides from the palm canopy into each section.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.show_floating_date !== false}
                    onChange={(e) => setSettings({ ...settings, show_floating_date: e.target.checked })}
                    className="w-5 h-5 accent-[#3C4A33]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SECTION_LABELS.map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-start justify-between gap-2 p-3 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/25 cursor-pointer"
                    >
                      <div>
                        <div className="font-semibold">{sec.label}</div>
                        <div className="text-[11px] text-[#583F2F]">{sec.hint}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={vis[sec.key] !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            section_visibility: { ...vis, [sec.key]: e.target.checked },
                          })
                        }
                        className="mt-0.5 w-4 h-4 accent-[#3C4A33]"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* B. Brand & SEO */}
              <section className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3">
                <h3 className="font-serif font-semibold text-xl">Site Identity, Branding &amp; SEO</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Site / Brand Name *</span>
                    <input
                      type="text"
                      required
                      value={settings.brand_name}
                      onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-semibold"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">WhatsApp Number *</span>
                    <input
                      type="text"
                      required
                      value={settings.whatsapp_number}
                      onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Browser SEO Title</span>
                    <input
                      type="text"
                      value={settings.site_meta_title || ""}
                      onChange={(e) => setSettings({ ...settings, site_meta_title: e.target.value })}
                      placeholder="Muslim Corner — Luxury Arabian Dates"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Footer Copyright</span>
                    <input
                      type="text"
                      value={settings.footer_copyright}
                      onChange={(e) => setSettings({ ...settings, footer_copyright: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">SEO Meta Description</span>
                  <textarea
                    rows={2}
                    value={settings.site_meta_description || ""}
                    onChange={(e) => setSettings({ ...settings, site_meta_description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
              </section>

              {/* C. Payments (bKash / Nagad / Rocket / COD) */}
              <section className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-4">
                <h3 className="font-serif font-semibold text-xl">Payment Methods (bKash, Nagad, Rocket, COD)</h3>
                <div className="flex flex-wrap gap-5 font-semibold">
                  {(
                    [
                      ["cod_enabled", "Cash on Delivery"],
                      ["bkash_enabled", "bKash"],
                      ["nagad_enabled", "Nagad"],
                      ["rocket_enabled", "Rocket"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[key] !== false}
                        onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                        className="accent-[#3C4A33]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">bKash Number</span>
                    <input
                      type="text"
                      value={settings.bkash_number}
                      onChange={(e) => setSettings({ ...settings, bkash_number: e.target.value })}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">bKash Type</span>
                    <select
                      value={settings.bkash_account_type || "Personal"}
                      onChange={(e) => setSettings({ ...settings, bkash_account_type: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                    >
                      <option value="Personal">Personal (Send Money)</option>
                      <option value="Merchant">Merchant (Payment)</option>
                      <option value="Agent">Agent (Cash Out)</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Nagad Number</span>
                    <input
                      type="text"
                      value={settings.nagad_number}
                      onChange={(e) => setSettings({ ...settings, nagad_number: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Rocket Number</span>
                    <input
                      type="text"
                      value={settings.rocket_number}
                      onChange={(e) => setSettings({ ...settings, rocket_number: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={settings.payment_instructions_en || ""}
                    onChange={(e) => setSettings({ ...settings, payment_instructions_en: e.target.value })}
                    placeholder="Extra payment note (English)"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                  <input
                    type="text"
                    value={settings.payment_instructions_bn || ""}
                    onChange={(e) => setSettings({ ...settings, payment_instructions_bn: e.target.value })}
                    placeholder="পেমেন্ট নির্দেশনা (বাংলা)"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
                  />
                </div>
              </section>

              {/* D. Shipping, Stock Alerts & Announcement */}
              <section className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-4">
                <h3 className="font-serif font-semibold text-xl">Shipping, Stock Alerts &amp; Banner</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Dhaka Delivery (৳)</span>
                    <input
                      type="number"
                      value={settings.delivery_charge_dhaka}
                      onChange={(e) => setSettings({ ...settings, delivery_charge_dhaka: Number(e.target.value || 0) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Outside Dhaka (৳)</span>
                    <input
                      type="number"
                      value={settings.delivery_charge_outside}
                      onChange={(e) => setSettings({ ...settings, delivery_charge_outside: Number(e.target.value || 0) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Free Ship Over (৳)</span>
                    <input
                      type="number"
                      value={settings.free_shipping_threshold}
                      onChange={(e) => setSettings({ ...settings, free_shipping_threshold: Number(e.target.value || 0) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#583F2F]">Low Stock Alert ≤</span>
                    <input
                      type="number"
                      value={settings.low_stock_threshold ?? 10}
                      onChange={(e) => setSettings({ ...settings, low_stock_threshold: Number(e.target.value || 0) })}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                    />
                  </label>
                </div>

                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={settings.show_announcement}
                    onChange={(e) => setSettings({ ...settings, show_announcement: e.target.checked })}
                    className="accent-[#3C4A33]"
                  />
                  Show Top Announcement Banner
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={settings.announcement_text_en}
                    onChange={(e) => setSettings({ ...settings, announcement_text_en: e.target.value })}
                    placeholder="Announcement (English)"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                  <input
                    type="text"
                    value={settings.announcement_text_bn}
                    onChange={(e) => setSettings({ ...settings, announcement_text_bn: e.target.value })}
                    placeholder="ঘোষণা (বাংলা)"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={settings.footer_phone}
                    onChange={(e) => setSettings({ ...settings, footer_phone: e.target.value })}
                    placeholder="Footer Phone"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                  <input
                    type="text"
                    value={settings.footer_email}
                    onChange={(e) => setSettings({ ...settings, footer_email: e.target.value })}
                    placeholder="Footer Email"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                  <input
                    type="text"
                    value={settings.footer_address}
                    onChange={(e) => setSettings({ ...settings, footer_address: e.target.value })}
                    placeholder="Footer Address"
                    className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </div>
              </section>
            </form>
          )}

          {/* 9. BACKUP & RECOVERY */}
          {tab === "backup" && (
            <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-6 space-y-4">
              <h2 className="font-serif font-semibold text-2xl">Full Portable Backup &amp; Recovery</h2>
              <p className="text-xs text-[#583F2F] max-w-xl">
                Exports all <strong>9 database tables</strong> (settings, categories, products, variants, gifts, oasis regions, coupons, orders, analytics) as one portable JSON file — zero vendor lock-in.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/api/admin/backup"
                  className="px-5 py-3 rounded-full bg-[#3C4A33] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download Full JSON Backup
                </a>
                <label className="px-5 py-3 rounded-full border border-[#8B6441]/45 bg-[#EDE3D0] hover:bg-[#DFCEB4] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {restoringBackup ? "Restoring..." : "Restore From JSON"}
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleRestoreFile(f);
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Modal (Details + Multi-Image + Variants) */}
      {editingProduct && (
        <AdminProductModal
          product={editingProduct}
          isNew={isNewProduct}
          categories={categories}
          onClose={() => setEditingProduct(null)}
          onSaved={loadAll}
          onUpload={uploadMediaFile}
          uploadingImage={uploadingImage}
          notify={notify}
        />
      )}

      {/* Gift Box Modal */}
      {editingGift && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/72 backdrop-blur-sm"
          onClick={() => setEditingGift(null)}
        >
          <form
            onSubmit={handleSaveGift}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 space-y-4 text-xs soft-oasis-shadow"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-serif font-semibold text-2xl">{isNewGift ? "New Gift Box" : "Edit Gift Box"}</h3>
              <button type="button" onClick={() => setEditingGift(null)} className="p-2 rounded-full border border-[#8B6441]/35">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required disabled={!isNewGift} placeholder="ID slug" value={editingGift.id} onChange={(e) => setEditingGift({ ...editingGift, id: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 disabled:opacity-60" />
              <input type="text" required placeholder="Name (EN)" value={editingGift.name} onChange={(e) => setEditingGift({ ...editingGift, name: e.target.value })} className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
              <input type="number" required placeholder="Price (৳)" value={editingGift.samplePriceBdt} onChange={(e) => setEditingGift({ ...editingGift, samplePriceBdt: Number(e.target.value || 0) })} className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums" />
              <input type="number" required placeholder="Stock" value={editingGift.stockQty} onChange={(e) => setEditingGift({ ...editingGift, stockQty: Number(e.target.value || 0) })} className="px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums" />
            </div>
            <input type="text" placeholder="Subtitle" value={editingGift.subtitle} onChange={(e) => setEditingGift({ ...editingGift, subtitle: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
            <div className="flex gap-2">
              <input type="text" placeholder="Image URL" value={editingGift.imageUrl || ""} onChange={(e) => setEditingGift({ ...editingGift, imageUrl: e.target.value })} className="flex-1 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
              <label className="px-3.5 py-2.5 rounded-xl border border-[#8B6441]/35 cursor-pointer font-semibold">
                Upload
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadMediaFile(f, "gifts");
                  if (url) setEditingGift((prev) => (prev ? { ...prev, imageUrl: url } : null));
                }} />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold">Save Gift Box</button>
            </div>
          </form>
        </div>
      )}

      {/* Region Edit Modal */}
      {editingRegion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/72 backdrop-blur-sm"
          onClick={() => setEditingRegion(null)}
        >
          <form
            onSubmit={handleSaveRegion}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 space-y-4 text-xs soft-oasis-shadow"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-serif font-semibold text-2xl">Edit Region: {editingRegion.name}</h3>
              <button type="button" onClick={() => setEditingRegion(null)} className="p-2 rounded-full border border-[#8B6441]/35">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input type="text" value={editingRegion.subtitle} onChange={(e) => setEditingRegion({ ...editingRegion, subtitle: e.target.value })} placeholder="Subtitle" className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
            <textarea rows={3} value={editingRegion.story} onChange={(e) => setEditingRegion({ ...editingRegion, story: e.target.value })} placeholder="Region story" className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
            <div className="flex gap-2">
              <input type="text" value={editingRegion.imageUrl || ""} onChange={(e) => setEditingRegion({ ...editingRegion, imageUrl: e.target.value })} placeholder="Background image URL" className="flex-1 px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35" />
              <label className="px-3.5 py-2.5 rounded-xl border border-[#8B6441]/35 cursor-pointer font-semibold">
                Upload
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadMediaFile(f, "regions");
                  if (url) setEditingRegion((prev) => (prev ? { ...prev, imageUrl: url } : null));
                }} />
              </label>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold">Save Region</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
