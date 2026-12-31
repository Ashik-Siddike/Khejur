"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Images,
  Layers,
  Package,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { CategoryRecord, ProductRecord, ProductVariantRecord } from "@/lib/types";

interface AdminProductModalProps {
  product: ProductRecord;
  isNew: boolean;
  categories: CategoryRecord[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onUpload: (file: File, folder: string) => Promise<string | null>;
  uploadingImage: boolean;
  notify: (msg: string) => void;
}

export function AdminProductModal({
  product,
  isNew,
  categories,
  onClose,
  onSaved,
  onUpload,
  uploadingImage,
  notify,
}: AdminProductModalProps) {
  const [innerTab, setInnerTab] = useState<"details" | "images" | "variants">("details");
  const [draft, setDraft] = useState<ProductRecord>({
    ...product,
    imageUrl: product.imageUrl || "",
    galleryUrls: [...(product.galleryUrls || [])],
  });
  const [flavorInput, setFlavorInput] = useState((product.flavorNotes || []).join(", "));
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Variants state (synced straight to `/api/variants` for existing products!)
  const [variants, setVariants] = useState<ProductVariantRecord[]>([...(product.variants || [])]);
  const [newVar, setNewVar] = useState({
    label: "",
    sku: "",
    priceBdt: Math.round((product.samplePriceBdt || 1000) * 1.9),
    comparePriceBdt: "",
    stockQty: 25,
    isDefault: false,
  });

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...draft,
        flavorNotes: flavorInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        badge: draft.badge?.trim() || null,
        imageUrl: draft.imageUrl?.trim() || null,
        galleryUrls: (draft.galleryUrls || []).filter(Boolean),
      };
      const res = await fetch("/api/products", {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        notify(data.error || "Failed to save product.");
        return;
      }
      notify(isNew ? "Product created!" : "Product updated!");
      await onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  // --- Multi-Image Gallery Actions ---
  const addGalleryUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    setDraft((prev) => {
      if (!prev.imageUrl) {
        return { ...prev, imageUrl: trimmed };
      }
      const next = [...(prev.galleryUrls || [])];
      if (!next.includes(trimmed) && prev.imageUrl !== trimmed) next.push(trimmed);
      return { ...prev, galleryUrls: next };
    });
  };

  const handleMultiUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const url = await onUpload(file, "products");
      if (url) addGalleryUrl(url);
    }
  };

  const makePrimary = (galleryIdx: number) => {
    const gallery = [...(draft.galleryUrls || [])];
    const chosen = gallery[galleryIdx];
    if (!chosen) return;
    const prevPrimary = draft.imageUrl;
    gallery.splice(galleryIdx, 1);
    if (prevPrimary) gallery.unshift(prevPrimary);
    setDraft({ ...draft, imageUrl: chosen, galleryUrls: gallery });
  };

  const moveGallery = (idx: number, dir: -1 | 1) => {
    const gallery = [...(draft.galleryUrls || [])];
    const target = idx + dir;
    if (target < 0 || target >= gallery.length) return;
    [gallery[idx], gallery[target]] = [gallery[target], gallery[idx]];
    setDraft({ ...draft, galleryUrls: gallery });
  };

  const removeGallery = (idx: number) => {
    const gallery = [...(draft.galleryUrls || [])];
    gallery.splice(idx, 1);
    setDraft({ ...draft, galleryUrls: gallery });
  };

  // --- Variants CRUD Actions ---
  const handleAddVariant = async () => {
    if (isNew) {
      notify("Save the product first, then add extra pack-size variants.");
      return;
    }
    if (!newVar.label.trim()) {
      notify("Enter a variant label (e.g. 250 g, 1 kg, 2 kg).");
      return;
    }
    const res = await fetch("/api/variants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: draft.id,
        label: newVar.label.trim(),
        sku: newVar.sku.trim(),
        priceBdt: Number(newVar.priceBdt || 0),
        comparePriceBdt: newVar.comparePriceBdt ? Number(newVar.comparePriceBdt) : null,
        stockQty: Number(newVar.stockQty || 0),
        isDefault: newVar.isDefault,
        isActive: true,
        sortOrder: variants.length + 1,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Could not add variant.");
      return;
    }
    setVariants((prev) =>
      data.variant.isDefault
        ? [...prev.map((v) => ({ ...v, isDefault: false })), data.variant]
        : [...prev, data.variant]
    );
    setNewVar({ label: "", sku: "", priceBdt: 0, comparePriceBdt: "", stockQty: 25, isDefault: false });
    notify("Variant added!");
    await onSaved();
  };

  const updateVariantRow = async (v: ProductVariantRecord) => {
    const res = await fetch("/api/variants", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Update failed.");
      return;
    }
    setVariants((prev) =>
      prev.map((x) => {
        if (x.id === data.variant.id) return data.variant;
        return data.variant.isDefault ? { ...x, isDefault: false } : x;
      })
    );
    notify("Variant saved!");
    await onSaved();
  };

  const moveVariant = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= variants.length) return;
    const copy = [...variants];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setVariants(copy);
    await fetch("/api/variants", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: copy.map((v) => v.id) }),
    });
    notify("Variant order saved!");
    await onSaved();
  };

  const deleteVariant = async (id: string) => {
    if (!confirm("Delete this pack-size variant?")) return;
    const res = await fetch(`/api/variants?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setVariants((prev) => prev.filter((v) => v.id !== id));
      notify("Variant removed.");
      await onSaved();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/74 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 sm:p-8 space-y-5 soft-oasis-shadow my-auto"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#B88B4A]/30 pb-4">
          <div>
            <h3 className="font-serif font-semibold text-2xl sm:text-3xl">
              {isNew ? "Add New Product" : `Edit: ${draft.name}`}
            </h3>
            <p className="text-xs text-[#583F2F]">
              Manage details, multi-image gallery, and pack-size variants (`500 g`, `1 kg`, etc.).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inner Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "details", label: "Details & Pricing", Icon: Package },
            { id: "images", label: `Photos (${(draft.imageUrl ? 1 : 0) + (draft.galleryUrls?.length || 0)})`, Icon: Images },
            { id: "variants", label: `Variants (${variants.length})`, Icon: Layers },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInnerTab(t.id as "details" | "images" | "variants")}
              className={`px-4 py-2 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                innerTab === t.id
                  ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                  : "bg-[#EDE3D0] text-[#583F2F] border-[#8B6441]/30"
              }`}
            >
              <t.Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveDetails} className="space-y-4 text-xs">
          {innerTab === "details" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Slug ID *</span>
                  <input
                    type="text"
                    required
                    disabled={!isNew}
                    value={draft.id}
                    onChange={(e) =>
                      setDraft({ ...draft, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
                    }
                    placeholder="ajwa-reserve"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 disabled:opacity-60"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Name (EN) *</span>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Name (BN)</span>
                  <input
                    type="text"
                    value={draft.nameBn || ""}
                    onChange={(e) => setDraft({ ...draft, nameBn: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Category *</span>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn} {!c.isVisible ? "(Hidden)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Origin *</span>
                  <input
                    type="text"
                    required
                    value={draft.origin}
                    onChange={(e) => setDraft({ ...draft, origin: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Ripeness</span>
                  <select
                    value={draft.ripeness}
                    onChange={(e) =>
                      setDraft({ ...draft, ripeness: e.target.value as "Khalal" | "Rutab" | "Tamr" })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  >
                    <option value="Khalal">Khalal</option>
                    <option value="Rutab">Rutab</option>
                    <option value="Tamr">Tamr</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Base Price (৳)</span>
                  <input
                    type="number"
                    required
                    value={draft.samplePriceBdt}
                    onChange={(e) => setDraft({ ...draft, samplePriceBdt: Number(e.target.value || 0) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Compare Price (৳)</span>
                  <input
                    type="number"
                    value={draft.originalPriceBdt ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        originalPriceBdt: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Base Pack</span>
                  <input
                    type="text"
                    value={draft.packWeight}
                    onChange={(e) => setDraft({ ...draft, packWeight: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Stock Qty</span>
                  <input
                    type="number"
                    value={draft.stockQty}
                    onChange={(e) => setDraft({ ...draft, stockQty: Number(e.target.value || 0) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Arabic Label</span>
                  <input
                    type="text"
                    value={draft.arabic}
                    onChange={(e) => setDraft({ ...draft, arabic: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-arabic text-base"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Badge (Optional)</span>
                  <input
                    type="text"
                    value={draft.badge || ""}
                    onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                    placeholder="Best Seller / New Harvest"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Flavor Notes (comma sep)</span>
                  <input
                    type="text"
                    value={flavorInput}
                    onChange={(e) => setFlavorInput(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Texture</span>
                  <input
                    type="text"
                    value={draft.texture}
                    onChange={(e) => setDraft({ ...draft, texture: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Pairing Suggestion</span>
                  <input
                    type="text"
                    value={draft.pairing}
                    onChange={(e) => setDraft({ ...draft, pairing: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Story (English)</span>
                  <textarea
                    rows={3}
                    value={draft.story}
                    onChange={(e) => setDraft({ ...draft, story: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#583F2F]">Story (Bengali)</span>
                  <textarea
                    rows={3}
                    value={draft.storyBn || ""}
                    onChange={(e) => setDraft({ ...draft, storyBn: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-6 pt-1 font-semibold">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                    className="accent-[#3C4A33]"
                  />
                  Active (visible on storefront)
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft.isFeatured}
                    onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })}
                    className="accent-[#3C4A33]"
                  />
                  Featured
                </label>
              </div>
            </>
          )}

          {innerTab === "images" && (
            <div className="space-y-5">
              {/* Primary Image */}
              <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] p-4 space-y-3">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#B88B4A]" /> Primary Cover Image
                </div>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  {draft.imageUrl ? (
                    <img
                      src={draft.imageUrl}
                      alt="Primary cover"
                      className="w-24 h-20 rounded-xl object-cover border border-[#8B6441]/30 shrink-0"
                    />
                  ) : (
                    <div className="w-24 h-20 rounded-xl bg-[#DFCEB4] border border-dashed border-[#8B6441]/40 flex items-center justify-center text-[11px] opacity-70 shrink-0">
                      No cover
                    </div>
                  )}
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={draft.imageUrl || ""}
                      onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                      placeholder="https://res.cloudinary.com/... or /images/..."
                      className="w-full px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/35"
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3 py-1.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingImage ? "Uploading..." : "Upload Cover"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await onUpload(f, "products");
                            if (url) setDraft((prev) => ({ ...prev, imageUrl: url }));
                          }}
                        />
                      </label>
                      {draft.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setDraft({ ...draft, imageUrl: "" })}
                          className="px-3 py-1.5 rounded-full border border-[#7C4227]/35 text-[#7C4227] font-semibold"
                        >
                          Clear Cover
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Gallery Images */}
              <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-sm">
                    Gallery Photos ({draft.galleryUrls?.length || 0})
                  </div>
                  <label className="px-3.5 py-2 rounded-full bg-[#2D1C14] text-[#EFE3CE] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? "Uploading..." : "Upload Multiple"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleMultiUpload(e.target.files)}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="Or paste extra image URL..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/35"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addGalleryUrl(galleryUrlInput);
                      setGalleryUrlInput("");
                    }}
                    className="px-4 py-2 rounded-xl border border-[#8B6441]/40 bg-[#F4EBD9] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>

                {(draft.galleryUrls?.length || 0) === 0 ? (
                  <p className="text-[11px] opacity-70">
                    No extra gallery images yet. Upload multiple angles or packaging shots above — then click Save Product.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {(draft.galleryUrls || []).map((url, idx) => (
                      <div key={url + idx} className="rounded-xl border border-[#8B6441]/25 bg-[#F4EBD9] overflow-hidden">
                        <img src={url} alt="" className="w-full h-24 object-cover" />
                        <div className="p-2 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => makePrimary(idx)}
                            className="text-[10px] font-semibold px-2 py-1 rounded bg-[#DFCEB4] hover:bg-[#B88B4A]/35"
                            title="Set as primary cover"
                          >
                            Primary
                          </button>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGallery(idx, -1)}
                              className="p-1 rounded border border-[#8B6441]/25 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === (draft.galleryUrls?.length || 0) - 1}
                              onClick={() => moveGallery(idx, 1)}
                              className="p-1 rounded border border-[#8B6441]/25 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeGallery(idx)}
                              className="p-1 rounded text-[#7C4227] hover:bg-[#7C4227]/12"
                            >
                              <Trash2 className="w-3 h-3" />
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

          {innerTab === "variants" && (
            <div className="space-y-4">
              {isNew ? (
                <div className="p-4 rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] text-xs">
                  Save this new product first — its base variant will be created automatically, then you can add 250 g, 500 g, 1 kg, or 2 kg variants here!
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {variants.map((v, idx) => (
                      <div
                        key={v.id}
                        className="rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] p-3.5 grid grid-cols-2 sm:grid-cols-12 gap-2 items-center"
                      >
                        <div className="col-span-2 sm:col-span-3 space-y-1">
                          <input
                            type="text"
                            value={v.label}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((x) => (x.id === v.id ? { ...x, label: e.target.value } : x))
                              )
                            }
                            placeholder="500 g"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4EBD9] border border-[#8B6441]/30 font-semibold"
                          />
                          <input
                            type="text"
                            value={v.sku}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((x) => (x.id === v.id ? { ...x, sku: e.target.value } : x))
                              )
                            }
                            placeholder="SKU"
                            className="w-full px-2.5 py-1 rounded-lg bg-[#F4EBD9] border border-[#8B6441]/25 text-[11px]"
                          />
                        </div>
                        <label className="sm:col-span-2 space-y-0.5 block">
                          <span className="text-[10px] opacity-70">Price (৳)</span>
                          <input
                            type="number"
                            value={v.priceBdt}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((x) =>
                                  x.id === v.id ? { ...x, priceBdt: Number(e.target.value || 0) } : x
                                )
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-[#F4EBD9] border border-[#8B6441]/30 tabular-nums"
                          />
                        </label>
                        <label className="sm:col-span-2 space-y-0.5 block">
                          <span className="text-[10px] opacity-70">Stock</span>
                          <input
                            type="number"
                            value={v.stockQty}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((x) =>
                                  x.id === v.id ? { ...x, stockQty: Number(e.target.value || 0) } : x
                                )
                              )
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-[#F4EBD9] border border-[#8B6441]/30 tabular-nums"
                          />
                        </label>
                        <div className="col-span-2 sm:col-span-3 flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1 text-[11px]">
                            <input
                              type="checkbox"
                              checked={v.isDefault}
                              onChange={(e) =>
                                updateVariantRow({ ...v, isDefault: e.target.checked })
                              }
                              className="accent-[#3C4A33]"
                            />
                            Default
                          </label>
                          <label className="inline-flex items-center gap-1 text-[11px]">
                            <input
                              type="checkbox"
                              checked={v.isActive}
                              onChange={(e) =>
                                updateVariantRow({ ...v, isActive: e.target.checked })
                              }
                              className="accent-[#3C4A33]"
                            />
                            Active
                          </label>
                        </div>
                        <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveVariant(idx, -1)}
                            className="p-1 rounded border border-[#8B6441]/25 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === variants.length - 1}
                            onClick={() => moveVariant(idx, 1)}
                            className="p-1 rounded border border-[#8B6441]/25 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateVariantRow(v)}
                            className="p-1.5 rounded bg-[#3C4A33] text-[#EFE3CE]"
                            title="Save variant"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteVariant(v.id)}
                            className="p-1.5 rounded text-[#7C4227] hover:bg-[#7C4227]/12"
                            title="Delete variant"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Variant Bar */}
                  <div className="rounded-2xl border border-dashed border-[#8B6441]/45 bg-[#F4EBD9] p-4 space-y-3">
                    <div className="font-semibold text-xs">Add New Pack-Size Variant</div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <input
                        type="text"
                        placeholder="Label (e.g. 250 g, 2 kg)"
                        value={newVar.label}
                        onChange={(e) => setNewVar({ ...newVar, label: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30"
                      />
                      <input
                        type="text"
                        placeholder="SKU (opt)"
                        value={newVar.sku}
                        onChange={(e) => setNewVar({ ...newVar, sku: e.target.value })}
                        className="px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30"
                      />
                      <input
                        type="number"
                        placeholder="Price ৳"
                        value={newVar.priceBdt}
                        onChange={(e) => setNewVar({ ...newVar, priceBdt: Number(e.target.value || 0) })}
                        className="px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 tabular-nums"
                      />
                      <input
                        type="number"
                        placeholder="Stock"
                        value={newVar.stockQty}
                        onChange={(e) => setNewVar({ ...newVar, stockQty: Number(e.target.value || 0) })}
                        className="px-3 py-2 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleAddVariant}
                        className="px-4 py-2 rounded-xl bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Save Bar (Details & Images persist through product save) */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#B88B4A]/30">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#8B6441]/35 font-semibold"
            >
              Close
            </button>
            {innerTab !== "variants" && (
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] font-semibold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving..." : isNew ? "Create Product" : "Save Product Changes"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
