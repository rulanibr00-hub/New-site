"use client";

import { useState } from "react";
import { whatsappUrl } from "../lib/messengers";

const phonePattern = /^\+?[\d\s()-]+$/;

export function BookingConfirmation({ initial, contact, bookingId }: { initial: string; contact: string; bookingId: string }) {
  const [text, setText] = useState(initial);
  const [copied, setCopied] = useState(false);
  const digits = contact.replace(/\D/g, "");
  const isPhone = phonePattern.test(contact) && digits.length >= 7 && digits.length <= 15;
  const isEmail = contact.includes("@");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="booking-confirmation">
      <label className="admin-field">Сообщение клиенту
        <textarea rows={16} value={text} maxLength={6000} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="admin-actions">
        <button className="admin-button" type="button" onClick={copy}>{copied ? "Скопировано" : "Скопировать"}</button>
        {isPhone && <a className="admin-secondary" href={whatsappUrl(contact, text)} target="_blank" rel="noopener noreferrer">Открыть в WhatsApp</a>}
        {isEmail && (
          <a className="admin-secondary" href={`mailto:${contact}?subject=${encodeURIComponent(`Заявка ${bookingId} подтверждена`)}&body=${encodeURIComponent(text)}`}>Написать на почту</a>
        )}
      </div>
      <p className="admin-muted">Текст можно поправить перед отправкой. Шаблон меняется в разделе «Тексты».</p>
    </div>
  );
}
