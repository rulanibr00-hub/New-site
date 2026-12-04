import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import {
  bookingNoteMaxLength, bookingStatusLabels, formatBookingTime, formatDepartureDate, getBooking,
  getBookingSchedule, inboxHref, isBookingId, readBookingFilters,
} from "@/lib/admin-booking-store";
import { storageErrorCode } from "@/lib/storage.mjs";
import { describeTelegramDeliveryError, telegramDeliveryPaused } from "@/lib/telegram-notifications";
import { getTelegramBookingDelivery } from "@/lib/telegram-store";
import { formatMoney } from "@/lib/tours";
import { cancelBooking, changeBookingStatus, rescheduleBooking, retryBookingTelegram, saveBookingNote } from "./actions";

export const metadata = { title: "Заявка" };

const telegramStatusLabels = {
  pending: "В очереди",
  sent: "Отправлено",
  failed: "Не удалось отправить",
  canceled: "Отменено после изменения настроек",
};

type BookingPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    status?: string | string[];
    after?: string | string[];
    error?: string | string[];
    notice?: string | string[];
  }>;
};

function messageForError(code: unknown) {
  if (code === "conflict") return "Заявка уже обработана. Ниже указан её текущий статус.";
  if (code === "invalid") return "Выберите подтверждение или отклонение заявки.";
  if (code === "storage") return "Не удалось обновить заявку. Попробуйте ещё раз.";
  if (code === "date") return "Выберите другую дату из расписания тура.";
  if (code === "confirm-date") return "Дата выезда прошла или больше не входит в расписание тура.";
  if (code === "tour") return "Для подтверждения или переноса тур должен быть опубликован.";
  if (code === "capacity") return "На выбранный выезд осталось меньше мест, чем нужно для этой группы.";
  if (code === "reschedule-conflict") return "Дата или статус заявки изменились. Проверьте заявку перед переносом.";
  if (code === "cancel-conflict") return "Дата или статус заявки изменились. Проверьте заявку перед отменой.";
  if (code === "note") return `Заметка может содержать до ${bookingNoteMaxLength} знаков.`;
  if (code === "note-conflict") return "Заметку уже изменили. Проверьте сохранённый текст и повторите правку.";
  if (code === "telegram_unavailable") return "Повторная отправка сейчас недоступна. Проверьте статус и настройки Telegram.";
  if (code === "telegram_storage") return "Не удалось вернуть уведомление Telegram в очередь. Попробуйте ещё раз.";
}

function messageForNotice(code: unknown) {
  if (code === "rescheduled") return "Дата выезда изменена.";
  if (code === "canceled") return "Заявка отменена.";
  if (code === "note-saved") return "Заметка сохранена.";
}

function BookingFormFields({ id, filters }: { id: string; filters: ReturnType<typeof readBookingFilters> }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      {filters.status && <input type="hidden" name="status" value={filters.status} />}
      {filters.after && <input type="hidden" name="after" value={filters.after} />}
    </>
  );
}

export default async function BookingDetailPage({ params, searchParams }: BookingPageProps) {
  await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isBookingId(id)) notFound();
  const filters = readBookingFilters(query.status, query.after);
  const errorMessage = messageForError(query.error);
  const notice = messageForNotice(query.notice);
  let booking: ReturnType<typeof getBooking>;

  try {
    booking = getBooking(id);
  } catch (error) {
    console.error("Не удалось прочитать заявку.", storageErrorCode(error));
    return (
      <main className="admin-page">
        <Link className="admin-back-link" href={inboxHref(filters)}>К заявкам</Link>
        <header className="admin-heading"><h1>Заявка {id}</h1></header>
        <p className="admin-error" role="alert">Не удалось загрузить заявку. Обновите страницу и попробуйте ещё раз.</p>
      </main>
    );
  }

  if (!booking) notFound();

  let schedule: ReturnType<typeof getBookingSchedule> | undefined;
  if (booking.status === "pending" || booking.status === "confirmed") {
    try {
      schedule = getBookingSchedule(booking);
    } catch (error) {
      console.error("Не удалось проверить расписание тура.", storageErrorCode(error));
    }
  }
  const confirmationProblem = !schedule
    ? schedule === null ? "Для подтверждения тур должен быть опубликован." : "Обновите страницу, чтобы проверить расписание."
    : !schedule.scheduled ? messageForError("confirm-date")
    : schedule.seats && schedule.seats.free < booking.people ? messageForError("capacity") : undefined;

  let delivery: ReturnType<typeof getTelegramBookingDelivery> | undefined;
  try {
    delivery = getTelegramBookingDelivery(id);
  } catch (error) {
    console.error("Не удалось прочитать статус уведомления Telegram.", storageErrorCode(error));
  }
  const retryable = delivery?.status === "failed" || delivery?.status === "canceled";
  const sending = (delivery?.lease_until ?? 0) > Date.now();
  const deliveryError = delivery?.error_code ? describeTelegramDeliveryError(delivery.error_code) : null;

  return (
    <main className="admin-page">
      <Link className="admin-back-link" href={inboxHref(filters)}>К заявкам</Link>
      <header className="admin-heading"><h1>Заявка {booking.id}</h1></header>
      {errorMessage && <p className="admin-error" role="alert">{errorMessage}</p>}
      {!errorMessage && notice && <p className="admin-success" role="status">{notice}</p>}

      <section className="admin-panel admin-booking-status" aria-labelledby="booking-status">
        <h2 id="booking-status">
          <span className="admin-booking-badge" data-status={booking.status}>{bookingStatusLabels[booking.status]}</span>
        </h2>
        <p>Поступила <time dateTime={booking.created_at}>{formatBookingTime(booking.created_at)}</time> по Бишкеку.</p>
        {booking.status === "pending" ? (
          <>
            {confirmationProblem && confirmationProblem !== errorMessage && <p className="admin-muted">{confirmationProblem}</p>}
            <form action={changeBookingStatus} className="admin-actions">
              <BookingFormFields id={booking.id} filters={filters} />
              <button type="submit" name="target" value="confirmed" className="admin-button" disabled={Boolean(confirmationProblem)}>Подтвердить заявку</button>
              <button type="submit" name="target" value="declined" className="admin-secondary">Отклонить заявку</button>
            </form>
          </>
        ) : (
          <p>Статус обновлён <time dateTime={booking.updated_at}>{formatBookingTime(booking.updated_at)}</time> по Бишкеку.</p>
        )}
      </section>

      <section className="admin-panel" aria-labelledby="booking-details">
        <h2 id="booking-details">Детали поездки</h2>
        <dl className="admin-grid">
          <div><dt>Тур</dt><dd>{booking.tour_title}</dd></div>
          <div><dt>Дата выезда</dt><dd><time dateTime={booking.departure_date}>{formatDepartureDate(booking.departure_date)}</time></dd></div>
          {booking.original_departure_date && (
            <div>
              <dt>Первоначальная дата выезда</dt>
              <dd><time dateTime={booking.original_departure_date}>{formatDepartureDate(booking.original_departure_date)}</time></dd>
            </div>
          )}
          {booking.rescheduled_at && (
            <div>
              <dt>Последний перенос, по Бишкеку</dt>
              <dd><time dateTime={booking.rescheduled_at}>{formatBookingTime(booking.rescheduled_at)}</time></dd>
            </div>
          )}
          <div><dt>Длительность, дней</dt><dd>{booking.days}</dd></div>
          <div><dt>Участники</dt><dd>{booking.people}</dd></div>
          {schedule?.seats && <div><dt>Свободные места на выезд</dt><dd>{schedule.seats.free} из {schedule.seats.total}</dd></div>}
          <div><dt>Вариант</dt><dd>{booking.with_guide ? "С гидом" : "Без гида"}</dd></div>
          <div><dt>Стоимость тура</dt><dd>{formatMoney(booking.base)}</dd></div>
          <div><dt>Услуги гида</dt><dd>{formatMoney(booking.guide)}</dd></div>
          <div><dt>Итого</dt><dd><strong>{formatMoney(booking.total)}</strong></dd></div>
        </dl>
      </section>

      {booking.status === "confirmed" && (
        <section className="admin-panel" aria-labelledby="booking-manage">
          <h2 id="booking-manage">Перенос и отмена</h2>
          {schedule?.examples.length ? (
            <form action={rescheduleBooking} className="admin-booking-form">
              <BookingFormFields id={booking.id} filters={filters} />
              <input type="hidden" name="expectedDepartureDate" value={booking.departure_date} />
              <div className="admin-field admin-booking-date">
                <label htmlFor="booking-new-date">Новая дата выезда</label>
                <input
                  type="date"
                  name="departureDate"
                  id="booking-new-date"
                  min={schedule.minDate}
                  max={schedule.maxDate}
                  list="booking-departure-examples"
                  aria-describedby="booking-date-help"
                  required
                />
                <datalist id="booking-departure-examples">
                  {schedule.examples.map((date) => <option key={date} value={date} />)}
                </datalist>
                <small id="booking-date-help">Ближайшие подходящие даты — {schedule.examples.map(formatDepartureDate).join(", ")}.</small>
              </div>
              <button type="submit" className="admin-button">Перенести выезд</button>
            </form>
          ) : (
            <p className="admin-muted">
              {schedule === undefined
                ? "Не удалось проверить расписание тура. Обновите страницу."
                : schedule === null
                  ? "Для переноса тур должен быть опубликован."
                  : schedule.shared
                    ? "На другие выезды пока нет мест для всей группы."
                    : "По расписанию тура других дат выезда нет."}
            </p>
          )}
          <details className="admin-booking-cancel">
            <summary>Отменить заявку</summary>
            <form action={cancelBooking} className="admin-booking-form">
              <BookingFormFields id={booking.id} filters={filters} />
              <input type="hidden" name="expectedDepartureDate" value={booking.departure_date} />
              <p>Отменить заявку на выезд <time dateTime={booking.departure_date}>{formatDepartureDate(booking.departure_date)}</time>?</p>
              <button type="submit" className="admin-secondary admin-booking-cancel-button">Подтвердить отмену</button>
            </form>
          </details>
        </section>
      )}

      <section className="admin-panel" aria-labelledby="booking-contact">
        <h2 id="booking-contact">Контакт клиента</h2>
        <dl className="admin-grid">
          <div><dt>Имя</dt><dd>{booking.name}</dd></div>
          <div><dt>Телефон или почта</dt><dd>{booking.contact}</dd></div>
        </dl>
        <p>Свяжитесь с клиентом, чтобы сообщить решение по заявке.</p>
      </section>

      <section className="admin-panel" aria-labelledby="booking-note">
        <h2 id="booking-note">Внутренняя заметка</h2>
        <form action={saveBookingNote} className="admin-booking-form">
          <BookingFormFields id={booking.id} filters={filters} />
          <input type="hidden" name="expectedNote" value={booking.admin_note} />
          <div className="admin-field admin-booking-note">
            <label htmlFor="booking-note-text">Заметка организатора</label>
            <textarea
              id="booking-note-text"
              name="note"
              key={booking.admin_note}
              defaultValue={booking.admin_note}
              maxLength={bookingNoteMaxLength}
              rows={4}
              aria-describedby="booking-note-help"
            />
            <small id="booking-note-help">Видна только в админке. До {bookingNoteMaxLength} знаков.</small>
          </div>
          <button type="submit" className="admin-button">Сохранить заметку</button>
        </form>
      </section>

      <section className="admin-panel admin-booking-status" aria-labelledby="booking-telegram">
        <h2 id="booking-telegram">Уведомление в Telegram</h2>
        {delivery ? (
          <>
            <p><strong>{delivery.status ? telegramStatusLabels[delivery.status] : "Уведомление не ставилось в очередь"}</strong></p>
            {deliveryError && <p className="admin-muted">{deliveryError}</p>}
            {telegramDeliveryPaused && <p className="admin-muted">Отправка в Telegram приостановлена настройкой сервера.</p>}
            {!telegramDeliveryPaused && delivery.status === "pending" && deliveryError && !sending && (
              <p className="admin-muted">Следующая попытка пройдёт автоматически.</p>
            )}
            {!telegramDeliveryPaused && delivery.status === "canceled" && sending && (
              <p className="admin-muted">Дождитесь результата предыдущей попытки.</p>
            )}
            {!telegramDeliveryPaused && retryable && delivery.enabled === 1 && !sending && (
              <form action={retryBookingTelegram} className="admin-actions">
                <BookingFormFields id={booking.id} filters={filters} />
                <button type="submit" className="admin-secondary" aria-describedby="telegram-retry-note">Повторить отправку</button>
                <p id="telegram-retry-note" className="admin-muted">Сообщение уйдёт в текущий чат из настроек Telegram.</p>
              </form>
            )}
            {!telegramDeliveryPaused && retryable && delivery.enabled === 0 && (
              <div className="admin-actions">
                <Link className="admin-secondary" href="/admin/settings">К настройкам Telegram</Link>
                <p className="admin-muted">Включите уведомления, чтобы повторить отправку.</p>
              </div>
            )}
            {!telegramDeliveryPaused && (delivery.status === "pending" || sending) && (
              <div className="admin-actions">
                <a className="admin-secondary" href={inboxHref(filters, id)}>Обновить статус</a>
              </div>
            )}
          </>
        ) : <p className="admin-error" role="alert">Не удалось загрузить статус доставки. Обновите страницу.</p>}
      </section>
    </main>
  );
}
