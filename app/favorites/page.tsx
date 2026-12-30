import type { Metadata } from "next";
import { FavoritesCatalog } from "../../components/catalog";
import { connection } from "next/server";
import { getSiteSettings, listPublishedTours } from "../../lib/catalog-store";
import { getLocale, getT } from "../../lib/locale";
import { getToday, localizeTour } from "../../lib/tours";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("fav.title") };
}

export default async function FavoritesPage() {
  await connection();
  const locale = await getLocale();
  const tours = listPublishedTours().map((tour) => localizeTour(tour, locale));
  return <main><FavoritesCatalog tours={tours} today={getToday()} demo={getSiteSettings().demo} /></main>;
}
