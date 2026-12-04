import { connection } from "next/server";
import { Catalog } from "../components/catalog";
import { getSiteSettings, listPublishedTours } from "../lib/catalog-store";
import { listReservedSeats } from "../lib/departure-capacity.mjs";
import { openBookings } from "../lib/storage.mjs";
import { getToday } from "../lib/tours";

export default async function HomePage() {
  await connection();
  const { headline, tagline, demo } = getSiteSettings();
  const today = getToday();
  const tours = listPublishedTours();
  const reservedSeats = listReservedSeats(openBookings(), today);
  return <main><Catalog tours={tours} today={today} reservedSeats={reservedSeats} headline={headline} tagline={tagline} demo={demo} /></main>;
}
