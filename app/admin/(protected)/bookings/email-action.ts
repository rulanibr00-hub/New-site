"use server";

import { requireAdminAction } from "@/lib/admin-auth";
import { getBooking, isBookingId } from "@/lib/admin-booking-store";
import { getSiteSettings } from "@/lib/catalog-store";
import { isEmailAddress, sendMail } from "@/lib/mail";

export type EmailResult = { ok: boolean; message: string };

const controls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;

// Sends the confirmation text the admin sees to the client's email from their booking.
export async function emailConfirmation(bookingId: string, text: string): Promise<EmailResult> {
  await requireAdminAction();
  if (!isBookingId(bookingId)) return { ok: false, message: "Заявка не найдена." };
  const body = text.replace(/\r\n?/g, "\n").trim();
  if (!body || body.length > 6000 || controls.test(body)) return { ok: false, message: "Проверьте текст письма: до 6000 символов." };
  try {
    const booking = getBooking(bookingId);
    if (!booking) return { ok: false, message: "Заявка не найдена." };
    if (booking.status !== "confirmed") return { ok: false, message: "Письмо можно отправить только по подтверждённой заявке." };
    const to = booking.contact.trim();
    if (!isEmailAddress(to)) return { ok: false, message: "В заявке указан не адрес почты." };
    return await sendMail({ to, subject: `Заявка ${booking.id} подтверждена — ${getSiteSettings().name}`, text: body }, `Подтверждение ${booking.id}`);
  } catch {
    console.error("Не удалось отправить письмо клиенту.");
    return { ok: false, message: "Не удалось отправить письмо. Попробуйте ещё раз." };
  }
}
