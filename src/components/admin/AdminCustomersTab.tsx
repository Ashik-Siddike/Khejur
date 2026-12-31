"use client";

import { useMemo, useState } from "react";
import { MessageCircle, Search } from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import { buildWhatsAppSendUrl, openWhatsAppUrl } from "@/lib/whatsapp";

interface AdminCustomersTabProps {
  orders: OrderRecord[];
  brandName: string;
}

export function AdminCustomersTab({ orders, brandName }: AdminCustomersTabProps) {
  const [search, setSearch] = useState("");

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        phone: string;
        name: string;
        email: string;
        district: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
      }
    >();
    for (const o of orders) {
      const key = (o.customer_phone || "").replace(/\D/g, "").slice(-10) || o.customer_phone;
      const existing = map.get(key);
      const amt = o.order_status === "Cancelled" ? 0 : Number(o.total_bdt || 0);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += amt;
        if (o.created_at > existing.lastOrderAt) {
          existing.lastOrderAt = o.created_at;
          existing.name = o.customer_name;
          existing.district = o.district;
        }
      } else {
        map.set(key, {
          phone: o.customer_phone,
          name: o.customer_name,
          email: o.customer_email || "",
          district: o.district,
          orderCount: 1,
          totalSpent: amt,
          lastOrderAt: o.created_at,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const q = search.trim().toLowerCase();
  const filtered = customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif font-semibold text-2xl">Customers ({customers.length})</h2>
          <p className="text-xs text-[#583F2F]">
            Automatically aggregated from saved orders — sorted by lifetime spend.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#583F2F]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, district..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F4EBD9] border border-[#8B6441]/30 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] p-10 text-center text-xs text-[#583F2F]">
          No customer records yet — customers appear automatically as soon as orders are placed.
        </div>
      ) : (
        <div className="rounded-2xl border border-[#B88B4A]/35 bg-[#F4EBD9] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#B88B4A]/30 bg-[#DFCEB4]/55 text-[#583F2F]">
              <tr>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Phone</th>
                <th className="py-3 px-4 font-semibold">District</th>
                <th className="py-3 px-4 font-semibold text-right">Orders</th>
                <th className="py-3 px-4 font-semibold text-right">Lifetime Spend</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B88B4A]/20">
              {filtered.map((c) => (
                <tr key={c.phone}>
                  <td className="py-3 px-4 font-semibold">{c.name}</td>
                  <td className="py-3 px-4 tabular-nums">{c.phone}</td>
                  <td className="py-3 px-4">{c.district}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold">{c.orderCount}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold text-[#7C4227]">
                    ৳{c.totalSpent.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppUrl(
                          buildWhatsAppSendUrl(
                            c.phone,
                            `Assalamu Alaikum ${c.name}, greetings from *${brandName}*!`
                          )
                        )
                      }
                      className="px-3 py-1.5 rounded-full bg-[#3C4A33] text-[#EFE3CE] font-semibold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" /> Chat
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
