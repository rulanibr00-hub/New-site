'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Clock3,
  Images, MapPin, Star, UsersRound, X,
} from 'lucide-react';
import type { PublicReview } from '../lib/review-types';
import { formatMoney, type getPublicTourRoute, type Tour } from '../lib/tours';
import { dayWord, intlTag, reviewWord } from '../lib/i18n';
import { useLocale, useT } from './locale-provider';
import { FavoriteButton } from './favorites';
import { ReviewForm } from './review-form';
import { TourRouteMap } from './tour-route-map';

type PublicTourRoute = ReturnType<typeof getPublicTourRoute>;

const tabs = [
  { id: 'route', label: 'tour.tab.route' },
  { id: 'included', label: 'tour.tab.included' },
  { id: 'details', label: 'tour.tab.details' },
  { id: 'reviews', label: 'tour.tab.reviews' },
] as const;

function hasDetails(tour: Tour) {
  return Boolean(tour.meetingPoint || tour.bring?.length || tour.excludes?.length || tour.cancellation);
}

function durationLabel(tour: Tour, locale: 'ru' | 'en') {
  const durations = tour.options.map(({ days }) => days);
  const min = Math.min(...durations);
  const max = Math.max(...durations);
  const unit = dayWord(locale, max);

  return min === max ? `${min} ${unit}` : `${min}–${max} ${unit}`;
}

function TourGallery({ tour }: { tour: Tour }) {
  const t = useT();
  const photos = [...new Set([tour.image, ...tour.gallery])];
  const [current, setCurrent] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  function open(index: number, button: HTMLButtonElement) {
    setCurrent(index);
    opener.current = button;
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      closeButton.current?.focus({ preventScroll: true });
    }
  }

  function step(direction: number) {
    setCurrent((index) => (index + direction + photos.length) % photos.length);
  }

  function handleKeys(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Tab') {
      const controls = event.currentTarget.querySelectorAll('button');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
      return;
    }
    if (photos.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return (
    <>
      <div className="tour-gallery" data-count={Math.min(photos.length, 3)}>
        {photos.slice(0, 3).map((photo, index) => (
          <button
            aria-haspopup="dialog"
            aria-label={t('gallery.open', { n: index + 1, total: photos.length })}
            className="tour-gallery-tile"
            key={photo}
            onClick={(event) => open(index, event.currentTarget)}
            type="button"
          >
            <Image
              src={photo}
              alt=""
              fill
              unoptimized
              sizes={index === 0 ? '(max-width: 680px) 100vw, 65vw' : '32vw'}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </button>
        ))}
        {photos.length > 1 && (
          <button aria-haspopup="dialog" className="tour-gallery-all" type="button" onClick={(event) => open(0, event.currentTarget)}>
            <Images aria-hidden="true" size={19} /> {t('gallery.all')}
          </button>
        )}
      </div>

      <dialog
        aria-labelledby="tour-gallery-title"
        className="tour-lightbox"
        ref={dialog}
        onKeyDown={handleKeys}
        onClose={() => {
          opener.current?.focus({ preventScroll: true });
          opener.current = null;
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="tour-lightbox-content">
          <div className="tour-lightbox-header">
            <h2 id="tour-gallery-title">{tour.title}</h2>
            <button ref={closeButton} type="button" onClick={() => dialog.current?.close()} aria-label={t('gallery.close')}>
              <X aria-hidden="true" size={23} />
            </button>
          </div>
          <div className="tour-lightbox-photo">
            <Image src={photos[current]} alt={t('gallery.photo', { title: tour.title, n: current + 1 })} fill unoptimized sizes="90vw" />
          </div>
          <div className="tour-lightbox-nav">
            {photos.length > 1 && (
              <button type="button" aria-label={t('gallery.prev')} onClick={() => step(-1)}>
                <ChevronLeft aria-hidden="true" />
              </button>
            )}
            <span aria-live="polite">{t('gallery.counter', { n: current + 1, total: photos.length })}</span>
            {photos.length > 1 && (
              <button type="button" aria-label={t('gallery.next')} onClick={() => step(1)}>
                <ChevronRight aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

function TourSections({ tour, route, reviews }: { tour: Tour; route: PublicTourRoute; reviews: PublicReview[] }) {
  const t = useT();
  const locale = useLocale();
  const reviewDate = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: 'long', timeZone: 'Asia/Bishkek' });
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const visibleTabs = tabs.filter(({ id }) => id !== 'details' || hasDetails(tour));

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (active - 1 + visibleTabs.length) % visibleTabs.length; break;
      case 'ArrowRight': next = (active + 1) % visibleTabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = visibleTabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="tour-sections">
      <div aria-label={t('tour.tabsAria')} className="tour-tabs" onKeyDown={handleKeys} role="tablist">
        {visibleTabs.map(({ id, label }, index) => (
          <button
            aria-controls="tour-section-panel"
            aria-selected={index === active}
            id={`tour-tab-${id}`}
            key={id}
            onClick={() => setActive(index)}
            ref={(button) => { buttons.current[index] = button; }}
            role="tab"
            tabIndex={index === active ? 0 : -1}
            type="button"
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div aria-labelledby={`tour-tab-${visibleTabs[active].id}`} id="tour-section-panel" role="tabpanel" tabIndex={0}>
        {visibleTabs[active].id === 'route' && (
          <>
            <p className="tour-description" style={{ whiteSpace: 'pre-line' }}>{tour.description}</p>
            {(route.points.length > 0 || Boolean(route.track?.length)) && <TourRouteMap {...route} />}
            <h2>{tour.options.every(({ days }) => days === 1) ? t('tour.programDay') : t('tour.programTrip')}</h2>
            <ol className="tour-program">
              {tour.program.map(({ time, title, description }, index) => (
                <li key={`${time}-${title}-${index}`}>
                  <div className="tour-program-title"><strong>{time}</strong> <span>{title}</span></div>
                  {description && <p>{description}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
        {visibleTabs[active].id === 'included' && (
          <>
            <h2>{t('tour.includedTitle')}</h2>
            {tour.includes.length > 0 ? <ul className="tour-includes">
              {tour.includes.map((include) => <li key={include}><Check aria-hidden="true" size={20} /> {include}</li>)}
            </ul> : <p>{t('tour.includedUnknown')}</p>}
            <p>{t('tour.includedNote')}</p>
          </>
        )}
        {visibleTabs[active].id === 'details' && (
          <>
            <h2>{t('tour.detailsTitle')}</h2>
            {tour.meetingPoint && (
              <>
                <h3>{t('tour.meeting')}</h3>
                <p>{tour.meetingPoint}</p>
              </>
            )}
            {tour.bring && tour.bring.length > 0 && (
              <>
                <h3>{t('tour.bring')}</h3>
                <ul className="tour-includes">
                  {tour.bring.map((item) => <li key={item}><Check aria-hidden="true" size={20} /> {item}</li>)}
                </ul>
              </>
            )}
            {tour.excludes && tour.excludes.length > 0 && (
              <>
                <h3>{t('tour.excludes')}</h3>
                <ul className="tour-includes">
                  {tour.excludes.map((item) => <li key={item}><X aria-hidden="true" size={20} /> {item}</li>)}
                </ul>
              </>
            )}
            {tour.cancellation && (
              <>
                <h3>{t('tour.cancellation')}</h3>
                <p style={{ whiteSpace: 'pre-line' }}>{tour.cancellation}</p>
              </>
            )}
          </>
        )}
        {visibleTabs[active].id === 'reviews' && (
          <>
            <h2>{t('tour.reviewsTitle')}</h2>
            {reviews.length > 0 ? (
              <ul className="tour-reviews">
                {reviews.map((review) => (
                  <li key={review.id}>
                    <div className="tour-review-head">
                      <strong>{review.author}</strong>
                      <span role="img" aria-label={t('tour.reviewAria', { n: review.rating })}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                      {review.verified && <span className="tour-review-badge">{t('tour.verified')}</span>}
                      <time dateTime={review.createdAt}>{reviewDate.format(new Date(review.createdAt))}</time>
                    </div>
                    <p style={{ whiteSpace: 'pre-line' }}>{review.body}</p>
                  </li>
                ))}
              </ul>
            ) : <p>{t('tour.noReviews')}</p>}
            <ReviewForm tourSlug={tour.slug} />
          </>
        )}
      </div>
    </div>
  );
}

export function TourDetail({ tour, demo, route, reviews, catalogHref, bookingHref }: {
  tour: Tour; demo: boolean; route: PublicTourRoute; reviews: PublicReview[]; catalogHref: string; bookingHref: string | null;
}) {
  const t = useT();
  const locale = useLocale();
  const ratingFormat = new Intl.NumberFormat(intlTag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const minPrice = Math.min(...tour.options.map(({ pricePerPerson }) => pricePerPerson));
  const hasGuide = tour.options.some(({ guidePerGroup }) => guidePerGroup !== null);

  return (
    <main className="shell tour-detail">
      <Link className="tour-back-link" href={catalogHref}><ArrowLeft aria-hidden="true" size={20} /> {t('tour.back')}</Link>
      <TourGallery tour={tour} />

      <div className="tour-detail-grid">
        <div className="tour-detail-heading">
          <p className="tour-region"><MapPin aria-hidden="true" size={21} /> {tour.region}</p>
          <h1>{tour.title}</h1>
          <div className="tour-meta">
            {tour.reviewCount > 0 && (
                <span title={demo ? t('tour.demoRating') : undefined}>
                <Star aria-hidden="true" size={22} className="tour-rating-star" />
                {ratingFormat.format(tour.rating)} · {tour.reviewCount} {reviewWord(locale, tour.reviewCount)}
              </span>
            )}
            <span><Clock3 aria-hidden="true" size={21} /> {durationLabel(tour, locale)}</span>
            <span>{t('tour.departure', { place: tour.departure })}</span>
            {tour.difficulty && <span>{t('tour.difficulty', { level: t(`difficulty.${tour.difficulty}`) })}</span>}
            {tour.minAge ? <span>{t('tour.age', { age: t('unit.ageFrom', { n: tour.minAge }) })}</span> : null}
          </div>
        </div>

        <aside aria-label={t('tour.bookingAria')} className="tour-booking-card">
          <div className="tour-price-row">
            <div>
              <p className="tour-price">{t('unit.from', { price: formatMoney(minPrice, locale) })}</p>
              <p className="tour-price-unit">{t('unit.perPerson')}</p>
            </div>
            <FavoriteButton slug={tour.slug} />
          </div>
          <div className="tour-booking-facts">
            <p><UsersRound aria-hidden="true" size={24} /> {hasGuide ? t('tour.withOrWithout') : t('tour.groupUpTo', { n: tour.groupLimit })}</p>
          </div>
          {bookingHref ? (
            <>
              <Link className="button tour-booking-link" href={bookingHref}>{t('tour.book')} <ArrowRight aria-hidden="true" size={22} /></Link>
              <p className="tour-booking-note">{t('tour.bookNote')}</p>
            </>
          ) : <p className="tour-booking-note">{t('tour.noDates')}</p>}
        </aside>

        <TourSections tour={tour} route={route} reviews={reviews} />
      </div>
    </main>
  );
}
