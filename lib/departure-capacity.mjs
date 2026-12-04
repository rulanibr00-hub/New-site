/** @typedef {import("node:sqlite").DatabaseSync} DatabaseSync */
/** @typedef {{weekdays: number[], startDate?: string | null, endDate?: string | null}} DepartureSchedule */
/** @typedef {DepartureSchedule & {bookingMode: string | null, groupLimit: number}} PublishedDeparture */

const bishkekDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Bishkek",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getToday() {
  return bishkekDate.format(new Date());
}

/** @param {DepartureSchedule} tour @param {string} date @param {string} today */
export function canDepart(tour, date, today = getToday()) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) return false;
  if ((tour.startDate && date < tour.startDate) || (tour.endDate && date > tour.endDate)) return false;

  const calendarDate = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(calendarDate.getTime())
    && calendarDate.toISOString().slice(0, 10) === date
    && tour.weekdays.includes(calendarDate.getUTCDay());
}

/** @param {DatabaseSync} db */
function hasCatalog(db) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'catalog_tours'").get());
}

/**
 * An unknown or pre-catalog tour has no managed schedule. Null means the tour is currently unpublished.
 * @param {DatabaseSync} db
 * @param {string} slug
 * @returns {PublishedDeparture | null | undefined}
 */
export function getPublishedDeparture(db, slug) {
  if (!hasCatalog(db)) return undefined;

  const row = db.prepare(`
    SELECT CASE WHEN published IS NOT NULL THEN
      json_object('bookingMode', json_extract(published, '$.bookingMode'),
        'groupLimit', json_extract(published, '$.groupLimit'),
        'weekdays', json_extract(published, '$.weekdays'),
        'startDate', json_extract(published, '$.startDate'),
        'endDate', json_extract(published, '$.endDate'))
    END AS schedule
    FROM catalog_tours WHERE slug = ?
  `).get(slug);
  if (!row) return undefined;
  return typeof row.schedule === "string" ? JSON.parse(row.schedule) : null;
}

/** @param {DatabaseSync} db @param {string} slug @param {string} date */
export function countReservedSeats(db, slug, date) {
  const row = db.prepare(`
    SELECT coalesce(sum(people), 0) AS seats FROM bookings
    WHERE status = 'confirmed' AND tour_slug = ? AND departure_date = ?
  `).get(slug, date);
  return Number(row?.seats ?? 0);
}

/**
 * @param {DatabaseSync} db
 * @param {string} today
 * @param {string} [slug]
 * @param {{sharedOnly?: boolean}} [options]
 * @returns {Record<string, Record<string, number>>}
 */
export function listReservedSeats(db, today, slug, { sharedOnly = true } = {}) {
  if (sharedOnly && !hasCatalog(db)) return {};

  const publishedSharedTours = sharedOnly ? `
    JOIN catalog_tours AS tour ON tour.slug = booking.tour_slug
      AND json_extract(tour.published, '$.bookingMode') = 'shared'
  ` : "";
  const rows = /** @type {{tour_slug: string, departure_date: string, seats: number}[]} */ (db.prepare(`
    SELECT booking.tour_slug, booking.departure_date, sum(booking.people) AS seats
    FROM bookings AS booking ${publishedSharedTours}
    WHERE booking.status = 'confirmed' AND booking.departure_date >= ?
    ${slug === undefined ? "" : "AND booking.tour_slug = ?"}
    GROUP BY booking.tour_slug, booking.departure_date
  `).all(...(slug === undefined ? [today] : [today, slug])));

  /** @type {Map<string, [string, number][]>} */
  const byTour = new Map();
  for (const { tour_slug: tour, departure_date: date, seats } of rows) {
    const entries = byTour.get(tour);
    if (entries) entries.push([date, Number(seats)]);
    else byTour.set(tour, [[date, Number(seats)]]);
  }

  return Object.fromEntries(Array.from(byTour, ([tour, entries]) => [tour, Object.fromEntries(entries)]));
}
