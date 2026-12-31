"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Download,
  MessageCircle,
  Printer,
  Save,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import type { OrderRecord, OrderStatus, PaymentStatus } from "@/lib/types";
import { buildAdminReplyWhatsAppUrl, openWhatsAppUrl } from "@/lib/whatsapp";

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const PAYMENT_STATUS_STYLE: Record<PaymentStatus, string> = {
  unpaid: "bg-[#DFCEB4] text-[#583F2F]",
  pending_verification: "bg-[#C87B2D] text-[#EFE3CE]",
  paid: "bg-[#3C4A33] text-[#EFE3CE]",
  refunded: "bg-[#7C4227] text-[#EFE3CE]",
};

interface AdminOrdersTabProps {
  orders: OrderRecord[];
  brandName: string;
  onOrdersChange: (updater: (prev: OrderRecord[]) => OrderRecord[]) => void;
  notify: (msg: string) => void;
}

export function AdminOrdersTab({
  orders,
  brandName,
  onOrdersChange,
  notify,
}: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [payFilter, setPayFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null);
  const [courierDraft, setCourierDraft] = useState("");
  const [trackingDraft, setTrackingDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [etaDraft, setEtaDraft] = useState("");

  const openDetails = (o: OrderRecord) => {
    setDetailOrder(o);
    setCourierDraft(o.courier_name || "");
    setTrackingDraft(o.tracking_code || "");
    setNoteDraft(o.admin_notes || "");
    setEtaDraft(o.estimated_delivery || "");
  };

  const patchOrder = async (id: string, payload: Record<string, unknown>, msg: string) => {
    const res = await fetch("/api/orders", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      notify(data.error || "Could not update order");
      return null;
    }
    onOrdersChange((prev) => prev.map((o) => (o.id === id ? data.order : o)));
    if (detailOrder?.id === id) setDetailOrder(data.order);
    notify(msg);
    return data.order as OrderRecord;
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Permanently delete this order record?")) return;
    const res = await fetch(`/api/orders?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onOrdersChange((prev) => prev.filter((o) => o.id !== id));
      if (detailOrder?.id === id) setDetailOrder(null);
      notify("Order deleted.");
    }
  };

  const exportCsv = () => {
    const header = [
      "OrderNumber",
      "Date",
      "Customer",
      "Phone",
      "District",
      "Address",
      "Status",
      "PaymentMethod",
      "PaymentStatus",
      "SenderPhone",
      "TrxID",
      "Courier",
      "TrackingCode",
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
        o.payment_status || "unpaid",
        o.sender_phone || "",
        o.transaction_id || "",
        o.courier_name || "",
        o.tracking_code || "",
        o.total_bdt,
        (o.items || []).map((i) => `${i.name}${i.variant_label ? ` [${i.variant_label}]` : ""} x${i.qty}`).join(" | "),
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

  const needsVerificationCount = orders.filter(
    (o) => o.payment_status === "pending_verification"
  ).length;

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === "All" || o.order_status === statusFilter;
    const matchPay =
      payFilter === "All" ||
      (payFilter === "VERIFY"
        ? o.payment_status === "pending_verification"
        : o.payment_method === payFilter);
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q) ||
      (o.transaction_id || "").toLowerCase().includes(q) ||
      (o.sender_phone || "").toLowerCase().includes(q);
    return matchStatus && matchPay && matchQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif font-semibold text-2xl">Orders &amp; Payments</h2>
          <p className="text-xs text-[#583F2F]">
            Verify bKash/Nagad/Rocket TrxIDs, update fulfillment statuses, assign courier tracking, and message buyers.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2 rounded-full border border-[#8B6441]/40 bg-[#F4EBD9] hover:bg-[#DFCEB4] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#583F2F]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, name, phone, sender number, or bKash TrxID..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 text-xs"
            />
          </div>
          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/30 text-xs font-semibold"
          >
            <option value="All">All Payments</option>
            <option value="VERIFY">Needs Verification ({needsVerificationCount})</option>
            <option value="BKASH">bKash</option>
            <option value="NAGAD">Nagad</option>
            <option value="ROCKET">Rocket</option>
            <option value="COD">Cash on Delivery</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                statusFilter === st
                  ? "bg-[#2D1C14] text-[#EFE3CE] border-[#2D1C14]"
                  : "bg-[#EDE3D0] text-[#583F2F] border-[#8B6441]/25"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Order List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-10 text-center text-xs text-[#583F2F]">
          No matching orders found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => {
            const pStatus = (o.payment_status || "unpaid") as PaymentStatus;
            const isMfs = o.payment_method !== "COD";
            return (
              <div
                key={o.id || o.order_number}
                className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-5 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif font-semibold text-lg">{o.order_number}</span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#2D1C14] text-[#EFE3CE] font-semibold">
                        {o.payment_method}
                      </span>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold capitalize ${PAYMENT_STATUS_STYLE[pStatus]}`}>
                        {pStatus.replace("_", " ")}
                      </span>
                      <span className="text-xs text-[#583F2F] tabular-nums">
                        {new Date(o.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-xs text-[#2D1C14]">
                      <strong>{o.customer_name}</strong> · <span className="tabular-nums">{o.customer_phone}</span> · {o.district}
                    </div>
                    {isMfs && (
                      <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EDE3D0] border border-[#B88B4A]/45 text-xs tabular-nums">
                        <span>
                          Sender: <strong>{o.sender_phone || "-"}</strong>
                        </span>
                        <span className="opacity-40">|</span>
                        <span>
                          TrxID: <strong className="text-[#7C4227]">{o.transaction_id || "-"}</strong>
                        </span>
                        {o.id && pStatus !== "paid" && (
                          <button
                            type="button"
                            onClick={() =>
                              patchOrder(o.id!, { paymentStatus: "paid" }, `${o.payment_method} payment marked PAID!`)
                            }
                            className="ml-1 px-2.5 py-0.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Verify Paid
                          </button>
                        )}
                      </div>
                    )}
                    <div className="text-xs text-[#583F2F]">
                      {(o.items || []).map((it, idx) => (
                        <span key={idx}>
                          {idx > 0 ? " · " : ""}
                          {it.name}
                          {it.variant_label ? ` [${it.variant_label}]` : ""} ×{it.qty}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="font-serif font-bold text-xl text-[#7C4227] tabular-nums mr-1">
                      ৳{Number(o.total_bdt).toLocaleString()}
                    </span>
                    {o.id && (
                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          patchOrder(o.id!, { orderStatus: e.target.value }, `Status set to ${e.target.value}`)
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-[#EDE3D0] border border-[#8B6441]/35 text-xs font-semibold"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => openDetails(o)}
                      className="px-3 py-1.5 rounded-xl border border-[#8B6441]/35 hover:bg-[#DFCEB4] text-xs font-semibold"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsAppUrl(buildAdminReplyWhatsAppUrl(o, brandName))}
                      className="p-2 rounded-xl bg-[#3C4A33] text-[#EFE3CE] hover:bg-[#2E3927]"
                      title="Message on WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                    {o.id && (
                      <button
                        type="button"
                        onClick={() => handleDelete(o.id!)}
                        className="p-2 rounded-xl border border-[#7C4227]/35 text-[#7C4227] hover:bg-[#7C4227]/12"
                        title="Delete order"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Order Details / bKash Verification / Courier Drawer */}
      {detailOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E130D]/74 backdrop-blur-sm overflow-y-auto"
          onClick={() => setDetailOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-[#B88B4A]/45 bg-[#F4EBD9] p-6 sm:p-8 space-y-5 soft-oasis-shadow my-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#B88B4A]/30 pb-4">
              <div>
                <h3 className="font-serif font-semibold text-2xl sm:text-3xl">
                  {detailOrder.order_number}
                </h3>
                <p className="text-xs text-[#583F2F]">
                  Placed {new Date(detailOrder.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                  title="Print invoice"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="p-2 rounded-full border border-[#8B6441]/35 hover:bg-[#DFCEB4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-2xl bg-[#EDE3D0] p-4 space-y-1">
                <div className="font-semibold text-[#7C4227]">Customer</div>
                <div className="font-bold text-sm">{detailOrder.customer_name}</div>
                <div className="tabular-nums">{detailOrder.customer_phone}</div>
                {detailOrder.customer_email && <div>{detailOrder.customer_email}</div>}
                <div className="pt-1 text-[#583F2F]">
                  {detailOrder.address}, {detailOrder.thana ? `${detailOrder.thana}, ` : ""}
                  {detailOrder.district}
                </div>
                {detailOrder.customer_note && (
                  <div className="pt-1 italic text-[#583F2F]">Note: {detailOrder.customer_note}</div>
                )}
              </div>

              <div className="rounded-2xl bg-[#EDE3D0] p-4 space-y-2">
                <div className="font-semibold text-[#7C4227]">Payment Info</div>
                <div>
                  Method: <strong>{detailOrder.payment_method}</strong>
                </div>
                <div className="tabular-nums">
                  Sender: <strong>{detailOrder.sender_phone || "-"}</strong>
                </div>
                <div className="tabular-nums">
                  TrxID: <strong className="text-[#7C4227]">{detailOrder.transaction_id || "-"}</strong>
                </div>
                {detailOrder.id && (
                  <select
                    value={detailOrder.payment_status || "unpaid"}
                    onChange={(e) =>
                      patchOrder(detailOrder.id!, { paymentStatus: e.target.value }, "Payment status updated!")
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/35 font-semibold"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="pending_verification">Pending Verification</option>
                    <option value="paid">Paid / Verified</option>
                    <option value="refunded">Refunded</option>
                  </select>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#EDE3D0] p-4 space-y-2 text-xs">
              {(detailOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span>
                    <strong>{it.name}</strong>
                    {it.variant_label ? ` [${it.variant_label}]` : ""} ×{it.qty} ({it.subtitle})
                  </span>
                  <span className="tabular-nums font-semibold">৳{Number(it.line_total_bdt).toLocaleString()}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#B88B4A]/30 space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>৳{Number(detailOrder.subtotal_bdt).toLocaleString()}</span>
                </div>
                {Number(detailOrder.discount_bdt) > 0 && (
                  <div className="flex justify-between text-[#3C4A33] font-semibold">
                    <span>Discount ({detailOrder.coupon_code})</span>
                    <span>-৳{Number(detailOrder.discount_bdt).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span>৳{Number(detailOrder.delivery_charge_bdt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-1 border-t border-[#B88B4A]/30">
                  <span>Total Payable</span>
                  <span className="text-[#7C4227]">৳{Number(detailOrder.total_bdt).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Courier & Admin Notes */}
            {detailOrder.id && (
              <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#EDE3D0] p-4 space-y-3 text-xs">
                <div className="font-semibold flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#7C4227]" /> Courier &amp; Internal Notes
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={courierDraft}
                    onChange={(e) => setCourierDraft(e.target.value)}
                    placeholder="Courier (Steadfast / Pathao)"
                    className="px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30"
                  />
                  <input
                    type="text"
                    value={trackingDraft}
                    onChange={(e) => setTrackingDraft(e.target.value)}
                    placeholder="Tracking Code"
                    className="px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30"
                  />
                  <input
                    type="text"
                    value={etaDraft}
                    onChange={(e) => setEtaDraft(e.target.value)}
                    placeholder="Est. Delivery"
                    className="px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30"
                  />
                </div>
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Private admin notes..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      patchOrder(
                        detailOrder.id!,
                        {
                          courierName: courierDraft,
                          trackingCode: trackingDraft,
                          estimatedDelivery: etaDraft,
                          adminNotes: noteDraft,
                        },
                        "Courier & notes saved!"
                      )
                    }
                    className="px-5 py-2 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Fulfillment Details
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
