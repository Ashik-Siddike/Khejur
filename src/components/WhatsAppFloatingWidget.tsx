"use client";

import { useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { buildWhatsAppSendUrl, openWhatsAppUrl } from "@/lib/whatsapp";
import type { Locale } from "@/components/SiteHeader";

interface WhatsAppFloatingWidgetProps {
  whatsappNumber: string;
  brandName: string;
  locale: Locale;
}

export function WhatsAppFloatingWidget({
  whatsappNumber,
  brandName,
  locale,
}: WhatsAppFloatingWidgetProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const quickPrompts =
    locale === "bn"
      ? [
          "আসসালামু আলাইকুম! আমি খেজুর অর্ডার করতে চাই।",
          "ডেলিভারি চার্জ ও সময় কতদিন লাগবে?",
          "ঈদ বা উপহারের গিফট বক্স সম্পর্কে জানতে চাই।",
        ]
      : [
          "Assalamu Alaikum! I would like to order dates.",
          "What are the delivery charges and timelines?",
          "Tell me about your custom gifting keepsake boxes.",
        ];

  const handleSend = (overrideText?: string) => {
    const text = (overrideText ?? message).trim();
    if (!text) return;
    const url = buildWhatsAppSendUrl(whatsappNumber, text);
    openWhatsAppUrl(url);
    setMessage("");
    setOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 font-ui print:hidden">
      {open && (
        <div className="mb-3 w-[320px] sm:w-[360px] rounded-3xl border border-[#B88B4A]/45 bg-[#291B14] text-[#EFE3CE] soft-oasis-shadow overflow-hidden">
          <div className="px-4 py-3.5 bg-[#3A251A] border-b border-[#B88B4A]/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#3C4A33] border border-[#B88B4A]/50 flex items-center justify-center">
                <MessageCircle className="w-4 h-4 text-[#EFE3CE]" />
              </div>
              <div>
                <div className={`font-semibold text-base leading-tight text-[#EFE3CE] ${locale === "bn" ? "font-bn" : "font-serif"}`}>
                  {locale === "bn" ? `${brandName} সহায়তা` : `${brandName} Concierge`}
                </div>
                <div className={`text-[11px] text-[#DC9B48] ${locale === "bn" ? "font-bn" : ""}`}>
                  {locale === "bn" ? "সরাসরি WhatsApp-এ যোগাযোগ" : "Direct WhatsApp Support"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp concierge"
              className="p-1.5 rounded-full hover:bg-[#B88B4A]/20 text-[#CDB99C]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className={`p-3 rounded-2xl rounded-bl-sm bg-[#3A251A] border border-[#B88B4A]/22 text-[#EFE3CE] leading-relaxed ${locale === "bn" ? "font-bn" : ""}`}>
              {locale === "bn"
                ? "আসসালামু আলাইকুম! আপনার পছন্দের খেজুর অর্ডার বা যেকোনো প্রশ্নের জন্য সরাসরি WhatsApp-এ লিখুন।"
                : "Assalamu Alaikum! Message us directly on WhatsApp to confirm availability, delivery, or custom gift boxes."}
            </div>

            <div className="space-y-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#241610] hover:bg-[#3C4A33] border border-[#B88B4A]/28 text-[#EFE3CE] text-xs transition flex items-center justify-between gap-2"
                >
                  <span className={locale === "bn" ? "font-bn" : ""}>{prompt}</span>
                  <Send className="w-3 h-3 text-[#DC9B48] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-[#241610] border-t border-[#B88B4A]/25 flex items-center gap-2"
          >
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={locale === "bn" ? "মেসেজ লিখুন..." : "Write a message..."}
              className={`flex-1 px-3.5 py-2 rounded-full bg-[#3A251A] border border-[#B88B4A]/35 text-xs text-[#EFE3CE] placeholder:text-[#CDB99C]/60 focus:outline-none focus:border-[#DC9B48] ${locale === "bn" ? "font-bn" : ""}`}
            />
            <button
              type="submit"
              disabled={!message.trim()}
              aria-label="Send message on WhatsApp"
              className="p-2.5 rounded-full bg-[#3C4A33] hover:bg-[#4B5D40] disabled:opacity-45 text-[#EFE3CE] transition shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat on WhatsApp"
        className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#3C4A33]/92 hover:bg-[#2F3B27] text-[#EFE3CE] border border-[#B88B4A]/65 soft-oasis-shadow flex items-center justify-center transition-transform hover:scale-105 ml-auto backdrop-blur-sm"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />}
      </button>
    </div>
  );
}
