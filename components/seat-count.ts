const russianPlural = new Intl.PluralRules("ru-RU");

export type ReservedSeatsByTour = Record<string, Record<string, number>>;

export function reservedSeatsForTour(seats: ReservedSeatsByTour, slug: string) {
  return Object.hasOwn(seats, slug) ? seats[slug] : undefined;
}

export function formatSeats(seats: number) {
  const plural = russianPlural.select(seats);
  return `${seats} ${plural === "one" ? "место" : plural === "few" ? "места" : "мест"}`;
}
