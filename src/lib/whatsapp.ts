import type { OrderLineItem, OrderRecord } from "@/lib/types";

/**
 * Normalizes Bangladesh & international mobile numbers to WhatsApp `wa/api` digits format.
 */
export function normalizeWhatsAppPhone(rawPhone?: string): string {
  const fallback = process.env.NEXT_PUBLIC_WHATSAPP_FALLBACK || "+8801700000000";
  let clean = (rawPhone || fallback).replace(/\D/g, "");
  if (clean.startsWith("01")) {
    clean = "88" + clean;
  } else if (!clean.startsWith("88") && clean.length === 10) {
    clean = "880" + clean;
  }
  return clean || "8801700000000";
}

export function buildWhatsAppSendUrl(phone: string | undefined, message: string): string {
  const cleanPhone = normalizeWhatsAppPhone(phone);
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
}

/**
 * Redirects user seamlessly to WhatsApp and logs an anonymous `whatsapp_clicks` metric.
 */
export function openWhatsAppUrl(url: string): void {
  if (typeof window === "undefined") return;

  fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metric: "whatsapp_clicks" }),
    keepalive: true,
  }).catch(() => {});

  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

  if (isMobile) {
    window.location.href = url;
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function buildSavedOrderWhatsAppMessage(
  order: OrderRecord,
  siteOrigin?: string,
  brandName = "Muslim Corner"
): string {
  const origin =
    siteOrigin ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:3055");

  const itemsText = (order.items as OrderLineItem[])
    .map(
      (item, idx) =>
        `${idx + 1}. *${item.name}*${item.variant_label ? ` [${item.variant_label}]` : ""} (${item.subtitle})\n   Qty: ${item.qty} × ৳${Number(
          item.unit_price_bdt
        ).toLocaleString()} = ৳${Number(item.line_total_bdt).toLocaleString()}`
    )
    .join("\n\n");

  const couponLine = order.coupon_code
    ? `\n*Coupon (${order.coupon_code}):* -৳${Number(order.discount_bdt).toLocaleString()}`
    : "";

  const paymentNote =
    order.payment_method === "COD"
      ? "Cash on Delivery (COD)"
      : `${order.payment_method} (From: ${order.sender_phone || "-"}, TrxID: ${order.transaction_id || "Pending"})`;

  const trackUrl = `${origin}/track-order?order=${encodeURIComponent(order.order_number)}`;

  return `*${brandName.toUpperCase()} — NEW ORDER*
Order ID: *${order.order_number}*

*Customer:* ${order.customer_name}
*Phone:* ${order.customer_phone}
*Address:* ${order.address || ""}, ${order.district}${order.thana ? ` (${order.thana})` : ""}${
    order.customer_note ? `\n*Note:* ${order.customer_note}` : ""
  }

*Items:*
${itemsText}

---------------------------
*Subtotal:* ৳${Number(order.subtotal_bdt).toLocaleString()}${couponLine}
*Delivery:* ${Number(order.delivery_charge_bdt) === 0 ? "FREE" : `৳${Number(order.delivery_charge_bdt).toLocaleString()}`}
*Total Payable:* ৳${Number(order.total_bdt).toLocaleString()}
*Payment:* ${paymentNote}

Track Order: ${trackUrl}

_Please confirm stock & delivery timing. JazakAllah Khair!_`;
}

export function buildQuickBoxWhatsAppMessage(
  items: Array<{ name: string; subtitle: string; unitPriceBdt: number; qty: number }>,
  subtotal: number,
  brandName = "Muslim Corner"
): string {
  const lines = items
    .map(
      (i, idx) =>
        `${idx + 1}. *${i.name}* ×${i.qty} (${i.subtitle}) — ৳${(
          i.unitPriceBdt * i.qty
        ).toLocaleString()}`
    )
    .join("\n");

  return `*${brandName.toUpperCase()} — QUICK WHATSAPP ORDER*

${lines}

*Estimated Subtotal:* ৳${subtotal.toLocaleString()}
_(Delivery charge will be confirmed based on district.)_

_Please confirm availability & delivery time. JazakAllah Khair!_`;
}

export function buildAdminReplyWhatsAppUrl(order: OrderRecord, brandName = "Muslim Corner"): string {
  const payText =
    order.payment_method === "COD"
      ? "Cash on Delivery"
      : `${order.payment_method} (${order.payment_status === "paid" ? "Payment Verified" : "Verifying Payment"})`;
  const courierText =
    order.courier_name && order.tracking_code
      ? `\nCourier: ${order.courier_name} · Tracking: *${order.tracking_code}*`
      : "";
  const msg = `Assalamu Alaikum ${order.customer_name},\n\nThis is *${brandName}* regarding your order *${order.order_number}* (Status: *${order.order_status}*, Payment: ${payText}, Total: ৳${Number(order.total_bdt).toLocaleString()}).${courierText}\n\nJazakAllah Khair for choosing our harvest!`;
  return buildWhatsAppSendUrl(order.customer_phone, msg);
}
