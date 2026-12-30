import "server-only";
import { getPublishedTour, getSiteSettings, orgRoles } from "./catalog-store";
import { formatDepartureDate, type getBooking } from "./admin-booking-store";
import { formatMoney, getToday } from "./tours";
import { fillPlaceholders, type PageSlug } from "./page-content";
import { getPageText } from "./page-store";

export function renderPageBody(slug: PageSlug) {
  const settings = getSiteSettings();
  const page = getPageText(slug);
  const values = {
    name: settings.name,
    legalName: settings.legalName,
    orgRole: settings.orgRole ? orgRoles[settings.orgRole] : "",
    taxId: settings.taxId,
    registration: settings.registration,
    address: settings.address,
    licenseNumber: settings.licenseNumber,
    insurance: settings.insurance,
    email: settings.email,
    phone: settings.phone,
  };
  return { title: page.title, body: fillPlaceholders(page.body, values) };
}

type BookingForText = NonNullable<ReturnType<typeof getBooking>>;

const bulletList = (items?: string[]) => (items?.length ? "\n" + items.map((item) => `- ${item}`).join("\n") : "");

// Fills a booking template (confirmation message or contract) with data of one booking and its tour.
export function renderBookingText(slug: "confirmation" | "contract", booking: BookingForText) {
  const settings = getSiteSettings();
  const tour = getPublishedTour(booking.tour_slug, { includeRouteTrack: false });
  const values = {
    name: settings.name,
    legalName: settings.legalName,
    orgRole: settings.orgRole ? orgRoles[settings.orgRole] : "",
    taxId: settings.taxId,
    registration: settings.registration,
    address: settings.address,
    licenseNumber: settings.licenseNumber,
    insurance: settings.insurance,
    email: settings.email,
    phone: settings.phone,
    clientName: booking.name,
    contact: booking.contact,
    bookingId: booking.id,
    tourTitle: booking.tour_title,
    departureDate: formatDepartureDate(booking.departure_date),
    days: String(booking.days),
    people: String(booking.people),
    guide: booking.with_guide ? "С гидом" : "Без гида",
    base: formatMoney(booking.base),
    guideCost: formatMoney(booking.guide),
    total: formatMoney(booking.total),
    includes: bulletList(tour?.includes),
    excludes: bulletList(tour?.excludes),
    bring: bulletList(tour?.bring),
    meetingPoint: tour?.meetingPoint ?? "",
    cancellation: tour?.cancellation ?? "",
    today: formatDepartureDate(getToday()),
  };
  const page = getPageText(slug);
  return { title: page.title, body: fillPlaceholders(page.body, values) };
}
