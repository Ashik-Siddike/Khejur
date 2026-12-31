import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  getSupabaseEnv,
  requireMcAdmin,
} from "@/lib/supabase/server";
import {
  buildSavedOrderWhatsAppMessage,
  buildWhatsAppSendUrl,
} from "@/lib/whatsapp";
import type { OrderRecord } from "@/lib/types";

const CreateOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerPhone: z.string().trim().min(10, "Valid phone number is required").max(25),
  customerEmail: z.string().trim().max(120).optional().default(""),
  address: z.string().trim().min(5, "Delivery address is required").max(400),
  district: z.string().trim().min(2).max(80).default("Dhaka"),
  thana: z.string().trim().max(80).optional().default(""),
  customerNote: z.string().trim().max(400).optional().default(""),
  paymentMethod: z.enum(["COD", "BKASH", "NAGAD", "ROCKET"]).default("COD"),
  transactionId: z.string().trim().max(64).optional().default(""),
  senderPhone: z.string().trim().max(30).optional().default(""),
  couponCode: z.string().trim().max(40).optional().default(""),
  items: z
    .array(
      z.object({
        kind: z.enum(["product", "gift"]).default("product"),
        id: z.string().trim().min(1).max(80),
        variantId: z.string().trim().max(80).optional(),
        qty: z.number().int().min(1).max(50),
        note: z.string().trim().max(200).optional(),
      })
    )
    .min(1, "Your Iftar box is empty")
    .max(30),
});

const UpdateOrderSchema = z.object({
  id: z.string().uuid(),
  orderStatus: z
    .enum(["Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"])
    .optional(),
  paymentStatus: z
    .enum(["unpaid", "pending_verification", "paid", "refunded"])
    .optional(),
  courierName: z.string().max(100).optional(),
  trackingCode: z.string().max(100).optional(),
  adminNotes: z.string().max(1000).optional(),
  estimatedDelivery: z.string().max(80).optional(),
});

// ADMIN ONLY: List all orders
export async function GET(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  let query = admin.supabase
    .from("mc_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (status && status !== "All") {
    query = query.eq("order_status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, orders: data || [] });
}

// PUBLIC: Create order atomically via hardened Postgres RPC (uses cookie-aware client so signed-in customer JWT stamps user_id!)
export async function POST(req: Request) {
  if (!getSupabaseEnv().configured) {
    return NextResponse.json(
      {
        success: false,
        error: "Database is temporarily offline. Please order directly via WhatsApp.",
      },
      { status: 503 }
    );
  }
  const supabase = await createSupabaseServerClient();

  try {
    const parsed = CreateOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Please check your order details.",
        },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const { data, error } = await supabase.rpc("mc_create_order", {
      p_customer_name: v.customerName,
      p_customer_phone: v.customerPhone,
      p_address: v.address,
      p_district: v.district,
      p_thana: v.thana,
      p_customer_email: v.customerEmail,
      p_customer_note: v.customerNote,
      p_payment_method: v.paymentMethod,
      p_transaction_id: v.transactionId,
      p_sender_phone: v.senderPhone,
      p_coupon_code: v.couponCode,
      p_items: v.items,
    });

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: error?.message || "Could not place order." },
        { status: 400 }
      );
    }

    const { data: settings } = await supabase
      .from("mc_settings")
      .select("whatsapp_number, brand_name")
      .eq("id", 1)
      .maybeSingle();

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "http://localhost:3055";

    const order = data as OrderRecord;
    const waMessage = buildSavedOrderWhatsAppMessage(
      order,
      origin,
      settings?.brand_name || "Muslim Corner"
    );
    const whatsappUrl = buildWhatsAppSendUrl(settings?.whatsapp_number, waMessage);

    return NextResponse.json(
      { success: true, order, whatsappUrl },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected error placing order." },
      { status: 500 }
    );
  }
}

// ADMIN ONLY: Update status, payment verification, courier info & notes
export async function PUT(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  try {
    const parsed = UpdateOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid update payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.orderStatus) updates.order_status = parsed.data.orderStatus;
    if (parsed.data.paymentStatus) {
      updates.payment_status = parsed.data.paymentStatus;
      if (parsed.data.paymentStatus === "paid") {
        updates.payment_verified_at = new Date().toISOString();
      }
    }
    if (parsed.data.courierName !== undefined) updates.courier_name = parsed.data.courierName;
    if (parsed.data.trackingCode !== undefined) updates.tracking_code = parsed.data.trackingCode;
    if (parsed.data.adminNotes !== undefined) updates.admin_notes = parsed.data.adminNotes;
    if (parsed.data.estimatedDelivery !== undefined)
      updates.estimated_delivery = parsed.data.estimatedDelivery;

    const { data, error } = await admin.supabase
      .from("mc_orders")
      .update(updates)
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, order: data });
  } catch (err) {
    console.error("PUT /api/orders:", err);
    return NextResponse.json({ success: false, error: "Update failed." }, { status: 500 });
  }
}

// ADMIN ONLY: Delete cancelled/test order
export async function DELETE(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "Order id required." }, { status: 400 });
  }

  const { error } = await admin.supabase.from("mc_orders").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, deletedId: id });
}
