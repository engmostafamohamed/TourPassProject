import {
  formatList,
  formatMoney,
  formatNumber,
  formatRating,
  pickText,
  pickTextOrNull,
  type Language,
} from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { Departures, ProgrammeDetail, ProgrammeQuote, ProgrammeReviews } from '../api';
import { DeparturesList } from '../components/departures-list';
import { PriceCalculator } from '../components/price-calculator';
import { ReviewsList } from '../components/reviews-list';
import { programmeLength } from '../length';
import { Link } from '@/i18n/navigation';
import styles from './programme-page.module.css';

/**
 * `/programs/<slug>` — everything a visitor needs to decide.
 *
 * A server component, like the list: this is the page that gets shared and indexed, so the
 * words have to be in the HTML rather than fetched after it loads.
 *
 * Sections with no data are left out rather than rendered empty. Three of them have no data in
 * the seed at all — "not included", the gallery and the before-you-book policy text — because
 * the prototype's own files do not carry them. An empty "Not included" heading tells a visitor
 * nothing and tells a reviewer that the page is finished when it is not.
 *
 * **`highlights`, `includes` and `excludes` are single-language arrays** and are shown as
 * stored in both. They are `jsonb` arrays of plain strings in `catalog.prisma`, not of
 * `{ en, ar }`, so there is nothing to pick from; making them translatable is a schema change
 * and belongs with the admin editor that writes them (`UC-S22`), not here.
 */
export async function ProgrammePage({
  programme,
  departures,
  reviews,
  quote,
}: {
  programme: ProgrammeDetail;
  /** Null when the list could not be loaded: the rest of the page is still worth showing. */
  departures: Departures | null;
  /** Null for the same reason. A page without its reviews still sells the trip. */
  reviews: ProgrammeReviews | null;
  /** The standard price for one adult, from the API. Null if it could not be worked out. */
  quote: ProgrammeQuote | null;
}) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('programmes');
  const { terms } = programme;
  const blurb = pickTextOrNull(programme.blurb, locale);

  return (
    <main className={styles.page}>
      {/* The arrow is in the stylesheet, which mirrors it: written here it would point out of
          an Arabic page. */}
      <Link href="/programs" className={styles.back}>
        {t('backToProgrammes')}
      </Link>

      <header>
        <h1 className={styles.title}>{pickText(programme.title, locale)}</h1>
        <p className={styles.cities}>
          {programme.cities.map((city) => pickText(city.name, locale)).join(' · ')}
          {programme.cities.length > 0 ? ' · ' : ''}
          {programmeLength(programme.days, programme.nights, locale, t)}
          {' · '}
          {programme.rating === null ? (
            // The prototype's own wording for a trip nobody has reviewed. A rating of nought
            // would say the opposite of what is true.
            <span className={styles.new}>{t('newNoReviews')}</span>
          ) : (
            <>
              <span className={styles.rating}>{formatRating(programme.rating, locale)} ★</span>{' '}
              {programme.reviewCount === 1
                ? t('reviewsOne')
                : t('reviewsMany', { count: formatNumber(programme.reviewCount, locale) })}
            </>
          )}
        </p>
        {blurb ? <p className={styles.blurb}>{blurb}</p> : null}
      </header>

      <section className={styles.priceBox} aria-label={t('priceTerms')}>
        <div>
          <div className={styles.price}>
            {formatMoney(programme.priceFromMinor, programme.currency, locale)}
          </div>
          <div className={styles.priceNote}>{t('fromPerPerson')}</div>
        </div>
        <div className={styles.terms}>
          <div>{t('depositConfirms', { pct: formatNumber(terms.depositPct, locale) })}</div>
          <div>{balanceDue(terms.balanceDueDays, locale, t)}</div>
          <div>
            {terms.freeCancellationHours === 0
              ? t('noFreeCancellation')
              : t('freeCancellation', {
                  hours: formatNumber(terms.freeCancellationHours, locale),
                })}
          </div>
        </div>
      </section>

      {quote ? (
        <PriceCalculator slug={programme.slug} initialQuote={quote} departures={departures} />
      ) : (
        <p className={styles.failed}>{t('priceUnavailable')}</p>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('nextDepartures')}</h2>
        {departures ? (
          <DeparturesList departures={departures} slug={programme.slug} />
        ) : (
          <p className={styles.failed}>{t('departuresUnavailable')}</p>
        )}
      </section>

      {programme.highlights.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t('highlights')}</h2>
          <ul className={styles.list}>
            {programme.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className={styles.twoUp}>
        {programme.includes.length > 0 ? (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('included')}</h2>
            <ul className={styles.list}>
              {programme.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {programme.excludes.length > 0 ? (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('notIncluded')}</h2>
            <ul className={styles.list}>
              {programme.excludes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {programme.itinerary.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t('dayByDay')}</h2>
          <div>
            {programme.itinerary.map((day) => {
              const body = pickTextOrNull(day.body, locale);

              return (
                <article key={day.dayNo} className={styles.day}>
                  <div className={styles.dayNo}>{t('dayNo', { n: formatNumber(day.dayNo, locale) })}</div>
                  <div>
                    <div className={styles.dayTitle}>{pickText(day.title, locale)}</div>
                    {body ? <p className={styles.dayBody}>{body}</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('whatTravellersSaid')}</h2>
        {reviews ? (
          <ReviewsList reviews={reviews} />
        ) : (
          <p className={styles.failed}>{t('reviewsUnavailable')}</p>
        )}
      </section>

      {programme.guide ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{t('yourGuide')}</h2>
          <div className={styles.card}>
            <div className={styles.dayTitle}>{programme.guide.name}</div>
            <p className={styles.muted}>
              {t('guideSpeaks', { languages: formatList(programme.guide.languages, locale) })}
              {programme.guide.rating === null
                ? ''
                : ` · ${t('guideRated', { rating: formatRating(programme.guide.rating, locale) })}`}
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}

/** "the rest is due 14 days before departure", or "on departure day" when there is no window. */
function balanceDue(
  days: number,
  locale: Language,
  t: (key: string, values?: Record<string, string>) => string,
): string {
  if (days === 0) return t('balanceDueOnDay');
  if (days === 1) return t('balanceDueOne');

  return t('balanceDueMany', { days: formatNumber(days, locale) });
}
