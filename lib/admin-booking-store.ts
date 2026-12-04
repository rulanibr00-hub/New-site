import "server-only";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { ensureCatalog, getPublishedTour } from "@/lib/catalog-store";
import { countReservedSeats, listReservedSeats } from "@/lib/departure-capacity.mjs";
import { ensureReviews } from "@/lib/review-store";
import { openBookings } from "@/lib/storage.mjs";
import { availableSeats, canDepart, getToday, getUpcomingDepartures, type Tour } from "@/lib/tours";

export const bookingStatusLabels = {
  pending: "Новая",
  confirmed: "Подтверждена",
  declined: "Отклонена",
  canceled: "Отменена",
} as const;

export type BookingStatus = keyof typeof bookingStatusLabels;

type BookingSummary = {
  id: string;
  tour_title: string;
  departure_date: string;
  people: number;
  total: number;
  status: BookingStatus;
  created_at: string;
};

type BookingDetail = BookingSummary & {
  tour_slug: string;
  days: number;
  with_guide: 0 | 1;
  name: string;
  contact: string;
  base: number;
  guide: number;
  updated_at: string;
  admin_note: string;
  original_departure_date: string | null;
  rescheduled_at: string | null;
};

type BookingFilters = { status?: BookingStatus; after?: string };

export const bookingNoteMaxLength = 1000;

const pageSize = 25;
const validId = /^TT-[0-9A-F]{12}$/;
const departureDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const noteControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeZone: "Asia/Bishkek" });
const timeFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bishkek",
});

export function isBookingId(value: unknown): value is string {
  return typeof value === "string" && validId.test(value);
}

export function readBookingFilters(status: unknown, after: unknown): BookingFilters {
  return {
    status: typeof status === "string" && Object.hasOwn(bookingStatusLabels, status) ? status as BookingStatus : undefined,
    after: isBookingId(after) ? after : undefined,
  };
}

export function inboxHref({ status, after }: BookingFilters = {}, id?: string, error?: string, notice?: string) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (after) query.set("after", after);
  if (error) query.set("error", error);
  if (notice) query.set("notice", notice);
  return `/admin/bookings${id ? `/${id}` : ""}${query.size ? `?${query}` : ""}`;
}

export function formatDepartureDate(value: string) {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

export function formatBookingTime(value: string) {
  return timeFormat.format(new Date(value));
}

export function listBookings({ status, after }: BookingFilters) {
  const db = openBookings();
  const conditions: string[] = [];
  const values: SQLInputValue[] = [];

  if (status) {
    conditions.push("status = ?");
    values.push(status);
  }
  if (after) {
    const cursor = db.prepare("SELECT created_at FROM bookings WHERE id = ?").get(after);
    if (typeof cursor?.created_at === "string") {
      conditions.push("(created_at, id) < (?, ?)");
      values.push(cursor.created_at, after);
    }
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = db.prepare(`
    SELECT id, tour_title, departure_date, people, total, status, created_at
    FROM bookings ${where}
    ORDER BY created_at DESC, id DESC LIMIT ?
  `).all(...values, pageSize + 1) as BookingSummary[];

  return {
    rows: rows.slice(0, pageSize),
    next: rows.length > pageSize ? rows[pageSize - 1].id : undefined,
  };
}

export function getBooking(id: string) {
  return openBookings().prepare(`
    SELECT id, tour_slug, tour_title, departure_date, days, people, with_guide, name, contact, base, guide,
      total, status, created_at, updated_at, admin_note, original_departure_date, rescheduled_at
    FROM bookings WHERE id = ?
  `).get(id) as BookingDetail | undefined;
}

function saveBookingStatus(db: DatabaseSync, id: string, status: "confirmed" | "declined") {
  const result = db.prepare(`
    UPDATE bookings SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'
  `).run(status, new Date().toISOString(), id);

  if (result.changes) return "saved";

  const current = db.prepare("SELECT status FROM bookings WHERE id = ?").get(id);
  if (!current) return "missing";
  return current.status === status ? "saved" : "conflict";
}

function hasRoom(db: DatabaseSync, tour: Tour, date: string, people: number) {
  return tour.bookingMode !== "shared" || countReservedSeats(db, tour.slug, date) + people <= tour.groupLimit;
}

function withDepartureTransaction<Result>(change: (db: DatabaseSync) => Result) {
  const db = ensureReviews(ensureCatalog());
  // Serialize schedule and capacity checks with booking and catalog writes.
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = change(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

export function transitionBooking(id: string, status: "confirmed" | "declined") {
  if (status === "declined") return saveBookingStatus(openBookings(), id, status);

  return withDepartureTransaction((db) => {
    const booking = getBooking(id);
    if (!booking) return "missing";
    if (booking.status === "confirmed") return "saved";
    if (booking.status !== "pending") return "conflict";

    const tour = getPublishedTour(booking.tour_slug, { includeRouteTrack: false });
    if (!tour) return "tour";
    if (!canDepart(tour, booking.departure_date)) return "confirm-date";
    if (!hasRoom(db, tour, booking.departure_date, booking.people)) return "capacity";
    return saveBookingStatus(db, id, status);
  });
}

export function getBookingSchedule(booking: Pick<BookingDetail, "tour_slug" | "departure_date" | "people" | "status">) {
  const tour = getPublishedTour(booking.tour_slug, { includeRouteTrack: false });
  if (!tour) return null;
  const today = getToday();
  const shared = tour.bookingMode === "shared";
  const scheduled = canDepart(tour, booking.departure_date, today);
  const reservedSeats = shared
    ? listReservedSeats(openBookings(), today, tour.slug, { sharedOnly: false })[tour.slug]
    : undefined;
  return {
    scheduled,
    seats: shared && scheduled ? { free: availableSeats(tour, booking.departure_date, reservedSeats), total: tour.groupLimit } : null,
    shared,
    minDate: tour.startDate && tour.startDate > today ? tour.startDate : today,
    maxDate: tour.endDate,
    examples: booking.status === "confirmed" ? getUpcomingDepartures(tour, today, {
      reservedSeats,
      people: shared ? booking.people : 1,
      excludeDate: booking.departure_date,
    }) : [],
  };
}

function isDepartureDate(value: unknown): value is string {
  return typeof value === "string" && departureDatePattern.test(value);
}

export function updateBookingDeparture(id: string, expectedDate: unknown, departureDate: unknown) {
  if (!isDepartureDate(expectedDate) || !isDepartureDate(departureDate) || departureDate === expectedDate) return "date";

  return withDepartureTransaction((db) => moveConfirmedBooking(db, id, expectedDate, departureDate));
}

function moveConfirmedBooking(db: DatabaseSync, id: string, expectedDate: string, departureDate: string) {
  const booking = getBooking(id);
  if (!booking) return "missing";
  if (booking.status !== "confirmed") return "reschedule-conflict";
  if (booking.departure_date === departureDate) return "saved";
  if (booking.departure_date !== expectedDate) return "reschedule-conflict";

  const tour = getPublishedTour(booking.tour_slug, { includeRouteTrack: false });
  if (!tour) return "tour";
  if (!canDepart(tour, departureDate)) return "date";
  if (!hasRoom(db, tour, departureDate, booking.people)) return "capacity";

  db.prepare(`
    UPDATE bookings
    SET departure_date = ?, original_departure_date = COALESCE(original_departure_date, departure_date),
      rescheduled_at = ?
    WHERE id = ?
  `).run(departureDate, new Date().toISOString(), booking.id);
  return "saved";
}

export function cancelConfirmedBooking(id: string, expectedDate: unknown) {
  if (!isDepartureDate(expectedDate)) return "cancel-conflict";
  const db = openBookings();
  const result = db.prepare(`
    UPDATE bookings SET status = 'canceled', updated_at = ?
    WHERE id = ? AND status = 'confirmed' AND departure_date = ?
  `).run(new Date().toISOString(), id, expectedDate);
  if (result.changes) return "saved";

  const current = db.prepare("SELECT status, departure_date FROM bookings WHERE id = ?").get(id);
  if (!current) return "missing";
  return current.status === "canceled" && current.departure_date === expectedDate ? "saved" : "cancel-conflict";
}

export function updateBookingNote(id: string, expectedNote: unknown, note: unknown) {
  if (typeof expectedNote !== "string" || typeof note !== "string") return "note";
  const previous = expectedNote.replace(/\r\n?/g, "\n");
  const cleanNote = note.replace(/\r\n?/g, "\n").trim();
  if (previous.length > bookingNoteMaxLength || cleanNote.length > bookingNoteMaxLength || noteControls.test(cleanNote)) {
    return "note";
  }

  const db = openBookings();
  const result = db.prepare(`
    UPDATE bookings SET admin_note = ? WHERE id = ? AND admin_note = ?
  `).run(cleanNote, id, previous);
  if (result.changes) return "saved";

  const current = db.prepare("SELECT admin_note FROM bookings WHERE id = ?").get(id);
  if (!current) return "missing";
  return current.admin_note === cleanNote ? "saved" : "note-conflict";
}
