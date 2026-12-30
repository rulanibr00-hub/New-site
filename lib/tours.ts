import type { Locale } from "./i18n";

export type TourOption = {
  id: string;
  days: number;
  pricePerPerson: number;
  guidePerGroup: number | null;
};

export type TourRoutePoint = {
  title: string;
  note: string;
  lat: number | null;
  lng: number | null;
};

export type LocatedTourRoutePoint = TourRoutePoint & { lat: number; lng: number };
export type TourRouteTrack = [lat: number, lng: number][][];

export const tourRoutePointLimit = 30;
export const tourRouteTrackPointLimit = 20_000;
export const tourRouteTrackPayloadLimit = 650_000;
// The Web Mercator projection used by the map tiles stops short of the poles.
export const tourRouteLatitudeLimit = 85.05112878;

export const tourDifficulties = { easy: "Лёгкий", moderate: "Средний", hard: "Сложный" } as const;
export type TourDifficulty = keyof typeof tourDifficulties;

export type TourTranslation = {
  title: string; region: string; category: string; summary: string; description: string; departure: string;
  meetingPoint: string; cancellation: string;
  includes: string[]; excludes: string[]; bring: string[];
  program: { time: string; title: string; description: string }[];
};

export type Tour = {
  slug: string;
  title: string;
  region: string;
  category: string;
  summary: string;
  description: string;
  image: string;
  gallery: string[];
  rating: number;
  reviewCount: number;
  departure: string;
  groupLimit: number;
  weekdays: number[];
  startDate?: string;
  endDate?: string;
  options: TourOption[];
  includes: string[];
  excludes?: string[];
  bring?: string[];
  difficulty?: TourDifficulty;
  minAge?: number;
  meetingPoint?: string;
  cancellation?: string;
  program: { time: string; title: string; description: string }[];
  routePoints?: TourRoutePoint[];
  routeTrack?: TourRouteTrack;
  en?: Partial<TourTranslation>;
};

const alaArchaExampleRoute: LocatedTourRoutePoint[] = [
  { title: "Сбор в Бишкеке", note: "Пример точки сбора. Место встречи уточнит организатор.", lat: 42.8750, lng: 74.6000 },
  { title: "Вход в парк", note: "Пример остановки у входа в национальный парк.", lat: 42.6703, lng: 74.5029 },
  { title: "Смотровая площадка", note: "Пример конечной точки прогулки в ущелье.", lat: 42.5590, lng: 74.4830 },
];

export function parseRouteCoordinate(value: unknown, limit: number) {
  if (value == null || (typeof value === "string" && !value.trim())) return null;

  let coordinate = value;
  if (typeof value === "string") {
    const raw = value.trim();
    if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw)) return undefined;
    coordinate = Number(raw.replace(",", "."));
  }
  return typeof coordinate === "number" && Number.isFinite(coordinate) && Math.abs(coordinate) <= limit
    ? coordinate
    : undefined;
}

export function isLocatedRoutePoint(point: TourRoutePoint): point is LocatedTourRoutePoint {
  return typeof point.lat === "number" && Number.isFinite(point.lat) && Math.abs(point.lat) <= tourRouteLatitudeLimit
    && typeof point.lng === "number" && Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
}

function normalTrackCoordinate(value: unknown, limit: number) {
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > limit) return undefined;
  // Six decimal places are sufficient for the map and keep the form payload bounded.
  return Math.max(-limit, Math.min(limit, Number(value.toFixed(6))));
}

export function normalizeTourRouteTrack(value: unknown): TourRouteTrack | undefined {
  if (!Array.isArray(value)) return undefined;

  let pointCount = 0;
  const track: TourRouteTrack = [];
  for (const rawSegment of value) {
    if (!Array.isArray(rawSegment) || rawSegment.length < 2) return undefined;
    pointCount += rawSegment.length;
    if (pointCount > tourRouteTrackPointLimit) return undefined;

    const segment: TourRouteTrack[number] = [];
    for (const point of rawSegment) {
      if (!Array.isArray(point) || point.length !== 2) return undefined;
      const lat = normalTrackCoordinate(point[0], tourRouteLatitudeLimit);
      const lng = normalTrackCoordinate(point[1], 180);
      if (lat === undefined || lng === undefined) return undefined;
      const previous = segment[segment.length - 1];
      if (!previous || previous[0] !== lat || previous[1] !== lng) segment.push([lat, lng]);
    }
    if (segment.length >= 2) track.push(segment);
  }
  return track.length ? track : undefined;
}

export function routeTrackDistanceKm(track: TourRouteTrack) {
  const radians = Math.PI / 180;
  const earthRadiusKm = 6_371.0088;
  let length = 0;
  for (const segment of track) {
    for (let index = 1; index < segment.length; index += 1) {
      const [startLat, startLng] = segment[index - 1];
      const [endLat, endLng] = segment[index];
      const latDelta = (endLat - startLat) * radians;
      const lngDelta = (endLng - startLng) * radians;
      const haversine = Math.sin(latDelta / 2) ** 2 + Math.sin(lngDelta / 2) ** 2
        * Math.cos(startLat * radians) * Math.cos(endLat * radians);
      length += 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, haversine)));
    }
  }
  return length;
}

export function getPublicTourRoute(tour: Tour, demo: boolean): {
  points: LocatedTourRoutePoint[]; track?: TourRouteTrack; isExample: boolean;
} {
  if (tour.routePoints || tour.routeTrack) {
    return { points: tour.routePoints?.filter(isLocatedRoutePoint) ?? [], track: tour.routeTrack, isExample: false };
  }
  if (demo && tour.slug === "ala-archa") return { points: alaArchaExampleRoute, isExample: true };
  return { points: [], isExample: false };
}

export const tours: Tour[] = [
  {
    slug: "ala-archa",
    title: "Поход в Ала-Арчу",
    region: "Чуйская область",
    category: "Пешие туры",
    summary: "Горная река, еловый лес и смотровая площадка с видом на Тянь-Шань.",
    description: "Утром выедем из Бишкека в ущелье Ала-Арча. Пройдём вдоль горной реки через еловый лес к смотровой площадке с видом на вершины Тянь-Шаня. Там сделаем остановку для отдыха и фотографий.",
    image: "/tours/ala-archa.webp",
    gallery: ["/tours/ala-archa.webp", "/tours/ala-archa-trail.webp", "/tours/ala-archa-peaks.webp"],
    rating: 4.9,
    reviewCount: 24,
    departure: "Бишкек",
    groupLimit: 12,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    options: [{ id: "1-day", days: 1, pricePerPerson: 3500, guidePerGroup: 4500 }],
    includes: ["Трансфер из Бишкека и обратно", "Вход в национальный парк"],
    program: [
      { time: "09:00", title: "Выезд из Бишкека", description: "Встречаемся в Бишкеке и едем к началу маршрута в национальном парке." },
      { time: "10:00", title: "Прогулка по парку", description: "Идём по тропе вдоль реки через еловый лес. На смотровой площадке остановимся на отдых и фотографии." },
      { time: "16:00", title: "Возвращение", description: "Спускаемся к месту встречи с водителем и отправляемся обратно в Бишкек." },
    ],
  },
  {
    slug: "issyk-kul",
    title: "Выходные на Иссык-Куле",
    region: "Иссык-Куль",
    category: "Озёра и каньоны",
    summary: "Южный берег озера, красные скалы каньона Сказка и ночёвка в гостевом доме.",
    description: "Отправимся на южный берег Иссык-Куля, где красные скалы каньона Сказка подступают к озеру. Прогуляемся по грунтовым тропам между скалами и проведём вечер у воды. В трёхдневной программе будет ещё один день на берегу.",
    image: "/tours/issyk-kul.webp",
    gallery: ["/tours/issyk-kul.webp"],
    rating: 4.8,
    reviewCount: 18,
    departure: "Бишкек",
    groupLimit: 10,
    weekdays: [0, 4, 5, 6],
    options: [
      { id: "2-days", days: 2, pricePerPerson: 7500, guidePerGroup: 7000 },
      { id: "3-days", days: 3, pricePerPerson: 10500, guidePerGroup: 9500 },
    ],
    includes: ["Трансфер по маршруту", "Проживание в гостевом доме по выбранной программе", "Вход в каньон Сказка"],
    program: [
      { time: "День 1", title: "Южный берег и каньон Сказка", description: "Выезжаем из Бишкека, гуляем по каньону и заселяемся в гостевой дом у озера." },
      { time: "День 2", title: "Прогулка вдоль озера", description: "Утро посвящаем побережью. В двухдневном туре после прогулки возвращаемся в Бишкек." },
      { time: "День 3", title: "День у воды и возвращение", description: "В трёхдневном туре проводим ещё одно утро на берегу и возвращаемся в Бишкек после обеда." },
    ],
  },
  {
    slug: "son-kul",
    title: "Сон-Куль и ночь в юрте",
    region: "Нарынская область",
    category: "Юрточные лагеря",
    summary: "Высокогорное озеро, прогулки по пастбищам и ночёвка в юрточном лагере.",
    description: "Через горные перевалы доберёмся до Сон-Куля и остановимся в юрточном лагере. Оттуда можно выйти к озеру, прогуляться по пастбищам и встретить закат у воды. В четырёхдневной программе проведём на озере дополнительный день.",
    image: "/tours/son-kul.webp",
    gallery: ["/tours/son-kul.webp"],
    rating: 5.0,
    reviewCount: 12,
    departure: "Бишкек",
    groupLimit: 8,
    weekdays: [1, 3, 5],
    options: [
      { id: "3-days", days: 3, pricePerPerson: 12000, guidePerGroup: 10000 },
      { id: "4-days", days: 4, pricePerPerson: 15500, guidePerGroup: 12500 },
    ],
    includes: ["Трансфер по маршруту", "Проживание по выбранной программе", "Завтраки в юрточном лагере"],
    program: [
      { time: "День 1", title: "Дорога к Сон-Кулю", description: "Выезжаем из Бишкека, останавливаемся на перевале и заселяемся в юрточный лагерь." },
      { time: "День 2", title: "Озеро и пастбища", description: "Гуляем по берегу и смотрим, как меняется цвет воды на закате." },
      { time: "День 3", title: "Утро на озере", description: "Завтракаем в лагере. В трёхдневном туре после завтрака выезжаем в Бишкек." },
      { time: "День 4", title: "Возвращение в Бишкек", description: "В четырёхдневной программе отправляемся в город после дополнительного дня на озере." },
    ],
  },
];

// English texts of the bundled demo tours; used only while a tour still has its original Russian title.
const demoEnglish: Record<string, Partial<TourTranslation>> = {
  "ala-archa": {
    title: "Hike in Ala-Archa", region: "Chuy region", category: "Hiking tours", departure: "Bishkek",
    summary: "A mountain river, spruce forest and a viewpoint over the Tian Shan.",
    description: "We leave Bishkek in the morning for the Ala-Archa gorge. We walk along the mountain river through spruce forest to a viewpoint with a view of the Tian Shan peaks, where we stop to rest and take photos.",
    includes: ["Transfer from and to Bishkek", "National park entrance"],
    program: [
      { time: "09:00", title: "Departure from Bishkek", description: "We meet in Bishkek and drive to the start of the route in the national park." },
      { time: "10:00", title: "Walk in the park", description: "We follow the trail along the river through spruce forest. At the viewpoint we stop to rest and take photos." },
      { time: "16:00", title: "Return", description: "We walk down to the meeting place with the driver and head back to Bishkek." },
    ],
  },
  "issyk-kul": {
    title: "A weekend at Issyk-Kul", region: "Issyk-Kul", category: "Lakes and canyons", departure: "Bishkek",
    summary: "The southern shore, the red rocks of Skazka Canyon and a night in a guesthouse.",
    description: "We head to the southern shore of Issyk-Kul, where the red rocks of Skazka Canyon come right down to the lake. We stroll along dirt paths between the cliffs and spend the evening by the water. The three-day program adds one more day on the shore.",
    includes: ["Transfers along the route", "Guesthouse stay for the chosen program", "Skazka Canyon entrance"],
    program: [
      { time: "Day 1", title: "Southern shore and Skazka Canyon", description: "We leave Bishkek, walk through the canyon and check in at a guesthouse by the lake." },
      { time: "Day 2", title: "A walk along the lake", description: "The morning is for the shore. On the two-day tour we return to Bishkek after the walk." },
      { time: "Day 3", title: "A day by the water and the return", description: "On the three-day tour we spend one more morning on the shore and return to Bishkek after lunch." },
    ],
  },
  "son-kul": {
    title: "Song-Kul and a night in a yurt", region: "Naryn region", category: "Yurt camps", departure: "Bishkek",
    summary: "A high-mountain lake, walks across pastures and a night in a yurt camp.",
    description: "We cross mountain passes to Song-Kul and stay in a yurt camp. From there you can walk to the lake, stroll across the pastures and watch the sunset by the water. The four-day program adds an extra day at the lake.",
    includes: ["Transfers along the route", "Accommodation for the chosen program", "Breakfasts at the yurt camp"],
    program: [
      { time: "Day 1", title: "The road to Song-Kul", description: "We leave Bishkek, stop at a pass and check in at the yurt camp." },
      { time: "Day 2", title: "The lake and the pastures", description: "We walk along the shore and watch the water change color at sunset." },
      { time: "Day 3", title: "Morning at the lake", description: "Breakfast at the camp. On the three-day tour we drive to Bishkek after breakfast." },
      { time: "Day 4", title: "Return to Bishkek", description: "On the four-day program we head to the city after an extra day at the lake." },
    ],
  },
};
const demoRussianTitles: Record<string, string> = {
  "ala-archa": "Поход в Ала-Арчу", "issyk-kul": "Выходные на Иссык-Куле", "son-kul": "Сон-Куль и ночь в юрте",
};

const somAmount = new Intl.NumberFormat("ru-RU");
const bishkekDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Bishkek",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const somAmountEn = new Intl.NumberFormat("en-GB");

export function formatMoney(amount: number, locale: Locale = "ru") {
  return locale === "en" ? `${somAmountEn.format(amount)} som` : `${somAmount.format(amount)} сом`;
}

// Returns the tour without translations; in English the filled English fields replace the Russian ones.
export function localizeTour(tour: Tour, locale: Locale): Tour {
  const { en: saved, ...base } = tour;
  const en = saved ?? (demoRussianTitles[tour.slug] === tour.title ? demoEnglish[tour.slug] : undefined);
  if (locale !== "en" || !en) return base;
  const pick = (value: string | undefined, fallback: string) => (value?.trim() ? value : fallback);
  const list = (value: string[] | undefined, fallback: string[] | undefined) => (value?.length ? value : fallback);
  return {
    ...base,
    title: pick(en.title, base.title),
    region: pick(en.region, base.region),
    category: pick(en.category, base.category),
    summary: pick(en.summary, base.summary),
    description: pick(en.description, base.description),
    departure: pick(en.departure, base.departure),
    meetingPoint: pick(en.meetingPoint, base.meetingPoint ?? "") || undefined,
    cancellation: pick(en.cancellation, base.cancellation ?? "") || undefined,
    includes: list(en.includes, base.includes) ?? [],
    excludes: list(en.excludes, base.excludes),
    bring: list(en.bring, base.bring),
    program: base.program.map((step, index) => {
      const translated = en.program?.[index];
      return translated ? {
        time: pick(translated.time, step.time),
        title: pick(translated.title, step.title),
        description: pick(translated.description, step.description),
      } : step;
    }),
  };
}

export function getToday() {
  return bishkekDate.format(new Date());
}

export function canDepart(tour: Tour, date: string, today = getToday()) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) {
    return false;
  }
  if ((tour.startDate && date < tour.startDate) || (tour.endDate && date > tour.endDate)) return false;

  const calendarDate = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(calendarDate.getTime())
    && calendarDate.toISOString().slice(0, 10) === date
    && tour.weekdays.includes(calendarDate.getUTCDay());
}

export function getUpcomingDepartures(tour: Tour, today: string) {
  const limit = 4;
  const start = tour.startDate && tour.startDate > today ? tour.startDate : today;
  const current = new Date(`${start}T00:00:00Z`);
  const dates: string[] = [];
  if (!Number.isFinite(current.getTime())) return dates;

  // A weekly schedule needs at most one week per departure.
  for (let offset = 0; offset < 7 * limit && dates.length < limit; offset += 1) {
    const date = current.toISOString().slice(0, 10);
    if (tour.endDate && date > tour.endDate) break;
    if (canDepart(tour, date, today)) dates.push(date);
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export function priceTour(tour: Tour, optionId: string, people: number, withGuide: boolean) {
  if (!Number.isInteger(people) || people < 1 || people > tour.groupLimit || typeof withGuide !== "boolean") {
    return null;
  }

  const option = tour.options.find((candidate) => candidate.id === optionId);
  if (!option || (withGuide && option.guidePerGroup === null)) {
    return null;
  }

  const base = option.pricePerPerson * people;
  const guide = withGuide ? (option.guidePerGroup ?? 0) : 0;
  return { base, guide, total: base + guide };
}
