import assert from "node:assert/strict";
import { test } from "node:test";
import { slugify } from "../lib/blog-limits";
import { messages } from "../lib/i18n";
import { canDepart, priceTour, type Tour } from "../lib/tours";

test("slugify transliterates Russian titles", () => {
  assert.equal(slugify("Что взять в поход"), "chto-vzyat-v-pokhod");
  assert.equal(slugify("  Ала-Арча!!  2027 "), "ala-archa-2027");
});

test("every Russian message has an English one and the other way round", () => {
  const ru = Object.keys(messages.ru).sort();
  const en = Object.keys(messages.en).sort();
  assert.deepEqual(en, ru);
  for (const key of ru) assert.ok(messages.en[key as keyof typeof messages.en].trim(), `empty English text: ${key}`);
});

const tour = {
  groupLimit: 6,
  weekdays: [1, 3], // Monday and Wednesday
  startDate: "2027-01-01",
  endDate: "2027-03-31",
  options: [
    { id: "1-day", days: 1, pricePerPerson: 3500, guidePerGroup: 2000 },
    { id: "no-guide", days: 1, pricePerPerson: 1000, guidePerGroup: null },
  ],
} as unknown as Tour;

test("priceTour sums people and guide", () => {
  assert.deepEqual(priceTour(tour, "1-day", 2, true), { base: 7000, guide: 2000, total: 9000 });
  assert.deepEqual(priceTour(tour, "1-day", 2, false), { base: 7000, guide: 0, total: 7000 });
});

test("priceTour rejects impossible requests", () => {
  assert.equal(priceTour(tour, "1-day", 0, false), null);
  assert.equal(priceTour(tour, "1-day", 7, false), null);
  assert.equal(priceTour(tour, "1-day", 1.5, false), null);
  assert.equal(priceTour(tour, "missing", 2, false), null);
  assert.equal(priceTour(tour, "no-guide", 2, true), null);
});

test("canDepart checks weekday, range and calendar", () => {
  const today = "2027-01-02";
  assert.equal(canDepart(tour, "2027-01-04", today), true); // Monday
  assert.equal(canDepart(tour, "2027-01-05", today), false); // Tuesday
  assert.equal(canDepart(tour, "2027-01-01", today), false); // in the past
  assert.equal(canDepart(tour, "2027-04-05", today), false); // after endDate
  assert.equal(canDepart(tour, "2027-02-30", today), false); // not a date
  assert.equal(canDepart(tour, "soon", today), false);
});
