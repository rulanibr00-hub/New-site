import { connection } from "next/server";
import { Catalog } from "../components/catalog";
import { HomeSections } from "../components/home-sections";
import { getSiteSettings, listPublishedTours } from "../lib/catalog-store";
import { getLocale } from "../lib/locale";
import { getToday, localizeTour } from "../lib/tours";

export default async function HomePage() {
  await connection();
  const locale = await getLocale();
  const { headline, tagline, demo } = getSiteSettings();
  const tours = listPublishedTours().map((tour) => localizeTour(tour, locale));
  return <main><Catalog tours={tours} today={getToday()} headline={headline} tagline={tagline} demo={demo} /><HomeSections locale={locale} /></main>;
}
