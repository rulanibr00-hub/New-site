import type { SiteSettings } from "./catalog-store";
import type { Tour } from "./tours";

// JSON-LD goes inside a <script>, so "<" must never appear raw.
export function jsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationData(settings: SiteSettings, site: URL) {
  const sameAs = [
    settings.instagram && `https://instagram.com/${settings.instagram}`,
    settings.telegram && `https://t.me/${settings.telegram}`,
  ].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: settings.legalName || settings.name,
    url: site.href,
    ...(settings.phone && { telephone: settings.phone }),
    ...(settings.email && { email: settings.email }),
    ...(settings.address && { address: { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "KG" } }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

export function tourData(tour: Tour, site: URL, rated: boolean) {
  const prices = tour.options.map((option) => option.pricePerPerson);
  const url = new URL(`/tours/${tour.slug}`, site).href;
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.title,
    description: tour.summary,
    url,
    image: new URL(tour.image, site).href,
    touristType: tour.category,
    ...(prices.length > 0 && {
      offers: { "@type": "Offer", url, price: Math.min(...prices), priceCurrency: "KGS", availability: "https://schema.org/InStock" },
    }),
    ...(rated && tour.reviewCount > 0 && tour.rating > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: tour.rating, reviewCount: tour.reviewCount },
    }),
  };
}
