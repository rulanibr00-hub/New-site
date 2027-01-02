"use client";

import { useState, useTransition } from "react";
import { emailConfirmation } from "@/app/admin/(protected)/bookings/email-action";
import { whatsappUrl } from "../lib/messengers";

const phonePattern = /^\+?[\d\s()-]+$/;

export function BookingConfirmation({ initial, contact, bookingId, canEmail }: { initial: string; contact: string; bookingId: string; canEmail: boolean }) {
  const [text, setText] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, startSending] = useTransition();
  const digits = contact.replace(/\D/g, "");
  const isPhone = phonePattern.test(contact) && digits.length >= 7 && digits.length <= 15;
  const isEmail = contact.includes("@");

  function sendEmail() {
    setSent(null);
    startSending(async () => setSent(await emailConfirmation(bookingId, text)));
  }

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
        {canEmail && (
          <button className="admin-button" type="button" onClick={sendEmail} disabled={sending}>{sending ? "Отправляем…" : "Отправить клиенту на почту"}</button>
        )}
        {isEmail && (
          <a className="admin-secondary" href={`mailto:${contact}?subject=${encodeURIComponent(`Заявка ${bookingId} подтверждена`)}&body=${encodeURIComponent(text)}`}>Написать на почту</a>
        )}
      </div>
      {sent && <p className={sent.ok ? "admin-success" : "admin-error"} role="status">{sent.ok ? "Письмо отправлено клиенту." : sent.message}</p>}
      <p className="admin-muted">Текст можно поправить перед отправкой. Шаблон меняется в разделе «Тексты».</p>
    </div>
  );
}
