import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { TourDetail } from '../../../components/tour-detail';
import { getPublishedTour, getSiteSettings } from '../../../lib/catalog-store';
import { listApprovedReviews } from '../../../lib/review-store';
import { publicSiteUrl } from '../../../lib/site';
import { jsonLd, tourData } from '../../../lib/structured-data';
import { getLocale } from '../../../lib/locale';
import { canDepart, getPublicTourRoute, getToday, getUpcomingDepartures, localizeTour } from '../../../lib/tours';
import '../../detail.css';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    region?: string | string[];
    category?: string | string[];
    date?: string | string[];
    people?: string | string[];
  }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const stored = getPublishedTour(slug, { includeRouteTrack: false });

  if (!stored) return {};
  const locale = await getLocale();
  const tour = localizeTour(stored, locale);
  const site = publicSiteUrl(getSiteSettings().demo);
  return {
    title: tour.title,
    description: tour.summary,
    ...(site && { alternates: { canonical: `/tours/${tour.slug}` } }),
    openGraph: {
      type: 'website',
      title: tour.title,
      description: tour.summary,
      locale: locale === 'en' ? 'en_GB' : 'ru_RU',
      ...(site && { url: `/tours/${tour.slug}`, images: [{ url: tour.image }] }),
    },
    twitter: { card: 'summary_large_image', title: tour.title, description: tour.summary },
  };
}

export default async function TourPage({ params, searchParams }: PageProps) {
  const [{ slug }, { region, category, date, people }] = await Promise.all([params, searchParams]);
  const stored = getPublishedTour(slug);

  if (!stored) notFound();
  const locale = await getLocale();
  const tour = localizeTour(stored, locale);

  const today = getToday();
  const filters = new URLSearchParams();
  if (typeof region === 'string' && region === tour.region) {
    filters.set('region', region);
  }
  if (typeof category === 'string' && category && category === tour.category) {
    filters.set('category', category);
  }
  if (typeof date === 'string' && canDepart(tour, date, today)) {
    filters.set('date', date);
  }
  if (typeof people === 'string' && /^[1-9]\d*$/.test(people) && Number(people) <= tour.groupLimit) {
    filters.set('people', people);
  }

  const query = filters.size > 0 ? `?${filters}` : '';
  const demo = getSiteSettings().demo;
  const bookingHref = getUpcomingDepartures(tour, today).length > 0 ? `/tours/${tour.slug}/book${query}` : null;
  const site = publicSiteUrl(demo);
  return (
    <>
    {site && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(tourData(tour, site, true)) }} />}
    <TourDetail
      tour={{ ...tour, routeTrack: undefined }}
      demo={demo}
      route={getPublicTourRoute(tour, demo)}
      reviews={listApprovedReviews(tour.slug)}
      catalogHref={`/${query}#tours`}
      bookingHref={bookingHref}
    />
    </>
  );
}
