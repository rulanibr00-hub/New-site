"use client";

import { MessageCircle, Send } from "lucide-react";
import { usePathname } from "next/navigation";
import { telegramUrl, whatsappUrl } from "../lib/messengers";

const greeting = "Здравствуйте! У меня вопрос по турам.";

export function FloatingContact({ whatsapp, telegram }: { whatsapp: string; telegram: string }) {
  const pathname = usePathname();
  if ((!whatsapp && !telegram) || pathname.startsWith("/admin")) return null;

  return (
    <div className="floating-contact" role="group" aria-label="Быстрая связь">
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
