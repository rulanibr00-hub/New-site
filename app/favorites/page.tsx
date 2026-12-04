import type { Metadata } from "next";
import { FavoritesCatalog } from "../../components/catalog";
import { connection } from "next/server";
import { getSiteSettings, listPublishedTours } from "../../lib/catalog-store";
import { listReservedSeats } from "../../lib/departure-capacity.mjs";
import { openBookings } from "../../lib/storage.mjs";
import { getToday } from "../../lib/tours";

export const metadata: Metadata = { title: "Избранные туры" };

export default async function FavoritesPage() {
  await connection();
  const today = getToday();
  const tours = listPublishedTours();
  const reservedSeats = listReservedSeats(openBookings(), today);
  return <main><FavoritesCatalog tours={tours} today={today} reservedSeats={reservedSeats} demo={getSiteSettings().demo} /></main>;
}
