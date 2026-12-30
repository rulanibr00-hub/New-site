import "server-only";
import { getPublishedTour, getSiteSettings, orgRoles } from "./catalog-store";
import { formatDepartureDate, type getBooking } from "./admin-booking-store";
import { formatMoney, getToday } from "./tours";
import { fillPlaceholders, localizedSlug, type PageSlug } from "./page-content";
import type { Locale } from "./i18n";
import { translate } from "./i18n";
import { getPageText } from "./page-store";

export function renderPageBody(slug: PageSlug, locale: Locale = "ru") {
  const settings = getSiteSettings();
  const page = getPageText(localizedSlug(slug, locale));
  const values = {
    name: settings.name,
    legalName: settings.legalName,
    orgRole: settings.orgRole ? (locale === "en" ? translate("en", settings.orgRole === "operator" ? "org.operator" : "org.agent") : orgRoles[settings.orgRole]) : "",
    taxId: settings.taxId,
    registration: settings.registration,
    address: settings.address,
    licenseNumber: settings.licenseNumber,
    insurance: settings.insurance,
    email: settings.email,
    phone: settings.phone,
  };
  const title = locale === "en" ? englishTitles[slug] ?? page.title : page.title;
  return { title, body: fillPlaceholders(page.body, values) };
}

const englishTitles: Partial<Record<PageSlug, string>> = {
  privacy: "Privacy policy", terms: "Booking terms", faq: "FAQ",
  homeSteps: "How it works", homeWhy: "Why choose us", homeHelp: "Can't find a tour",
};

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
