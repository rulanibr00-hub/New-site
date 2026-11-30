"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect, RedirectType } from "next/navigation";
import { after } from "next/server";
import { requireAdminAction } from "@/lib/admin-auth";
import {
  cancelConfirmedBooking,
  inboxHref,
  isBookingId,
  readBookingFilters,
  transitionBooking,
  updateBookingDeparture,
  updateBookingNote,
} from "@/lib/admin-booking-store";
import { storageErrorCode } from "@/lib/storage.mjs";
import { telegramDeliveryPaused, triggerTelegramDelivery } from "@/lib/telegram-notifications";
import { retryTelegramBooking } from "@/lib/telegram-store";

async function saveBookingChange(form: FormData, save: (id: string) => string, notice?: string) {
  await requireAdminAction();
  const id = form.get("id");
  if (!isBookingId(id)) notFound();
  const filters = readBookingFilters(form.get("status"), form.get("after"));

  let result;
  try {
    result = save(id);
  } catch (error) {
    console.error("Не удалось обновить заявку.", storageErrorCode(error));
    result = "storage";
  }

  if (result === "missing") notFound();
  revalidatePath(inboxHref());
  revalidatePath(inboxHref({}, id));
  if (result === "saved") redirect(inboxHref(filters, id, undefined, notice), RedirectType.replace);
  redirect(inboxHref(filters, id, result), RedirectType.replace);
}

export async function changeBookingStatus(form: FormData) {
  await saveBookingChange(form, (id) => {
    const target = form.get("target");
    return target === "confirmed" || target === "declined" ? transitionBooking(id, target) : "invalid";
  });
}

export async function rescheduleBooking(form: FormData) {
  await saveBookingChange(form, (id) => updateBookingDeparture(
    id, form.get("expectedDepartureDate"), form.get("departureDate"),
  ), "rescheduled");
}

export async function cancelBooking(form: FormData) {
  await saveBookingChange(form, (id) => cancelConfirmedBooking(id, form.get("expectedDepartureDate")), "canceled");
}

export async function saveBookingNote(form: FormData) {
  await saveBookingChange(form, (id) => updateBookingNote(id, form.get("expectedNote"), form.get("note")), "note-saved");
}

export async function retryBookingTelegram(form: FormData) {
  await requireAdminAction();
  const id = form.get("id");
  if (!isBookingId(id)) notFound();
  const filters = readBookingFilters(form.get("status"), form.get("after"));

  let error: "telegram_unavailable" | "telegram_storage" | undefined;
  try {
    if (telegramDeliveryPaused || !retryTelegramBooking(id)) error = "telegram_unavailable";
  } catch (cause) {
    console.error("Не удалось вернуть уведомление Telegram в очередь.", storageErrorCode(cause));
    error = "telegram_storage";
  }
  if (!error) {
    after(triggerTelegramDelivery);
    revalidatePath("/admin/settings");
  }
  revalidatePath(inboxHref({}, id));
  redirect(inboxHref(filters, id, error), RedirectType.replace);
}
