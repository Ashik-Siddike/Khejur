"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Edit3, Eye, EyeOff, Plus, Save, Trash2, Upload, X } from "lucide-react";
import type { CategoryRecord, ProductRecord } from "@/lib/types";

interface AdminCategoriesTabProps {
  categories: CategoryRecord[];
  products: ProductRecord[];
  onReload: () => Promise<void>;
  onUpload: (file: File, folder: string) => Promise<string | null>;
  uploadingImage: boolean;
  notify: (msg: string) => void;
}

const EMPTY_CAT: CategoryRecord = {
  id: "",
  nameEn: "",
  nameBn: "",
  descriptionEn: "",
  descriptionBn: "",
  imageUrl: "",
  isVisible: true,
  sortOrder: 10,
};

export function AdminCategoriesTab({
  categories,
  products,
  onReload,
  onUpload,
  uploadingImage,
  notify,
}: AdminCategoriesTabProps) {
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [isNew, setIsNew] = useState(false);

  const countInCategory = (catId: string) =>
    products.filter((p) => p.category === catId).length;

  const openNew = () => {
    setEditing({ ...EMPTY_CAT, sortOrder: categories.length + 1 });
    setIsNew(true);
  };

  const openEdit = (cat: CategoryRecord) => {
    setEditing({ ...cat, imageUrl: cat.imageUrl || "" });
    setIsNew(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/categories", {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editing,
        imageUrl: editing.imageUrl?.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Could not save category.");
      return;
    }
    notify(isNew ? "Category created!" : "Category updated!");
    setEditing(null);
    await onReload();
  };

  const handleToggleVisible = async (cat: CategoryRecord) => {
    const res = await fetch("/api/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cat, isVisible: !cat.isVisible }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Failed to update visibility.");
      return;
    }
    notify(data.category.isVisible ? "Category visible on storefront" : "Category hidden");
    await onReload();
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const res = await fetch("/api/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: copy.map((c) => c.id) }),
    });
    if (res.ok) {
      notify("Category order saved!");
      await onReload();
    }
  };

  const handleDelete = async (cat: CategoryRecord) => {
    if (!confirm(`Delete category "${cat.nameEn}" (${cat.id})?`)) return;
    const res = await fetch(`/api/categories?id=${encodeURIComponent(cat.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Could not delete category.");
      return;
    }
    notify("Category deleted.");
    await onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif font-semibold text-2xl">Product Categories</h2>
          <p className="text-xs text-[#583F2F]">
            Create, edit EN/BN descriptions, show/hide from shoppers, or reorder filter tabs.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          New Category
        </button>
      </div>

      <div className="space-y-3">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  className="p-1 rounded border border-[#8B6441]/30 disabled:opacity-30 hover:bg-[#DFCEB4]"
                  aria-label="Move category up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  className="p-1 rounded border border-[#8B6441]/30 disabled:opacity-30 hover:bg-[#DFCEB4]"
                  aria-label="Move category down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              {cat.imageUrl ? (
                <img
                  src={cat.imageUrl}
                  alt={cat.nameEn}
                  className="w-12 h-12 rounded-xl object-cover border border-[#8B6441]/25 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#DFCEB4] border border-[#8B6441]/25 flex items-center justify-center text-xs font-bold text-[#7C4227] shrink-0">
                  {cat.nameEn.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-serif font-semibold text-lg">{cat.nameEn}</span>
                  {cat.nameBn && <span className="font-bn text-sm text-[#583F2F]">({cat.nameBn})</span>}
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#DFCEB4] font-semibold">
                    {cat.id}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                      cat.isVisible
                        ? "bg-[#3C4A33] text-[#EFE3CE]"
                        : "bg-[#7C4227]/20 text-[#5B2714]"
                    }`}
                  >
                    {cat.isVisible ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="text-xs text-[#583F2F] line-clamp-1 mt-0.5">
                  {cat.descriptionEn || "No description yet"} · {countInCategory(cat.id)} product(s)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleToggleVisible(cat)}
                className="px-3 py-2 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {cat.isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {cat.isVisible ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="p-2 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                aria-label="Edit category"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="p-2 rounded-xl border border-[#7C4227]/35 text-[#7C4227] hover:bg-[#7C4227]/12"
                aria-label="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Category Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/72 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 sm:p-8 space-y-4 soft-oasis-shadow"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-2xl">
                {isNew ? "New Category" : `Edit Category: ${editing.nameEn}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Slug ID *</span>
                <input
                  type="text"
                  required
                  disabled={!isNew}
                  value={editing.id}
                  onChange={(e) =>
                    setEditing({ ...editing, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
                  }
                  placeholder="ramadan-combos"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 disabled:opacity-60"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Sort Order</span>
                <input
                  type="number"
                  value={editing.sortOrder}
                  onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value || 1) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 tabular-nums"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Name (English) *</span>
                <input
                  type="text"
                  required
                  value={editing.nameEn}
                  onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
                />
              </label>
              <label className="space-y-1 block">
                <span className="font-semibold text-[#583F2F]">Name (Bengali)</span>
                <input
                  type="text"
                  value={editing.nameBn}
                  onChange={(e) => setEditing({ ...editing, nameBn: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
                />
              </label>
            </div>

            <label className="space-y-1 block text-xs">
              <span className="font-semibold text-[#583F2F]">Description (English)</span>
              <textarea
                rows={2}
                value={editing.descriptionEn}
                onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
            </label>
            <label className="space-y-1 block text-xs">
              <span className="font-semibold text-[#583F2F]">Description (Bengali)</span>
              <textarea
                rows={2}
                value={editing.descriptionBn}
                onChange={(e) => setEditing({ ...editing, descriptionBn: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 font-bn"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <input
                type="text"
                value={editing.imageUrl || ""}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="Optional image URL..."
                className="flex-1 min-w-[180px] px-3 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35"
              />
              <label className="px-3.5 py-2.5 rounded-xl border border-[#8B6441]/40 hover:bg-[#DFCEB4] cursor-pointer font-semibold inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImage ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await onUpload(f, "categories");
                    if (url) setEditing((prev) => (prev ? { ...prev, imageUrl: url } : null));
                  }}
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={editing.isVisible}
                onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                className="accent-[#3C4A33]"
              />
              Show this category on the storefront
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full border border-[#8B6441]/35 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#3C4A33] hover:bg-[#2E3927] text-[#EFE3CE] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
