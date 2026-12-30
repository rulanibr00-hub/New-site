"use client";

import { MessageCircle, Send } from "lucide-react";
import { usePathname } from "next/navigation";
import { telegramUrl, whatsappUrl } from "../lib/messengers";
import { useT } from "./locale-provider";

export function FloatingContact({ whatsapp, telegram }: { whatsapp: string; telegram: string }) {
  const pathname = usePathname();
  const t = useT();
  const greeting = t("contact.greeting");
  if ((!whatsapp && !telegram) || pathname.startsWith("/admin")) return null;

  return (
    <div className="floating-contact" role="group" aria-label={t("contact.quick")}>
      {whatsapp && (
        <a href={whatsappUrl(whatsapp, greeting)} target="_blank" rel="noopener noreferrer">
          <MessageCircle aria-hidden="true" size={20} /> WhatsApp
        </a>
      )}
      {telegram && (
        <a href={telegramUrl(telegram, greeting)} target="_blank" rel="noopener noreferrer">
          <Send aria-hidden="true" size={20} /> Telegram
        </a>
      )}
    </div>
  );
}
