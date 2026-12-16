import { formatMoney } from '@tourpass/shared';
import Link from 'next/link';

import type { Departures, ProgrammeDetail, ProgrammeQuote, ProgrammeReviews } from '../api';
import { DeparturesList } from '../components/departures-list';
import { PriceCalculator } from '../components/price-calculator';
import { ReviewsList } from '../components/reviews-list';
import styles from './programme-page.module.css';

function length(days: number, nights: number): string {
  if (nights === 0) return days === 1 ? 'Day trip' : `${String(days)} days`;
  return `${String(days)} days, ${String(nights)} nights`;
}

/** "due 2 days before departure", or "due on the day" — the prototype's own wording. */
function balanceDue(days: number): string {
  if (days === 0) return 'the rest is due on departure day';
  return `the rest is due ${String(days)} day${days === 1 ? '' : 's'} before departure`;
}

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
 */
export function ProgrammePage({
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
  const { terms } = programme;

  return (
    <main className={styles.page}>
      <Link href="/programs" className={styles.back}>
        ← All programmes
      </Link>

      <header>
        <h1 className={styles.title}>{programme.title.en}</h1>
        <p className={styles.cities}>
          {programme.cities.map((city) => city.name.en).join(' · ')}
          {programme.cities.length > 0 ? ' · ' : ''}
          {length(programme.days, programme.nights)}
          {' · '}
          {programme.rating === null ? (
            // The prototype's own wording for a trip nobody has reviewed. A rating of nought
            // would say the opposite of what is true.
            <span className={styles.new}>New · no reviews yet</span>
          ) : (
            <>
              <span className={styles.rating}>{programme.rating.toFixed(1)} ★</span> (
              {String(programme.reviewCount)} review{programme.reviewCount === 1 ? '' : 's'})
            </>
          )}
        </p>
        {programme.blurb ? <p className={styles.blurb}>{programme.blurb.en}</p> : null}
      </header>

      <section className={styles.priceBox} aria-label="Price and booking terms">
        <div>
          <div className={styles.price}>{formatMoney(programme.priceFromMinor, programme.currency)}</div>
          <div className={styles.priceNote}>from, per person</div>
        </div>
        <div className={styles.terms}>
          <div>{String(terms.depositPct)}% deposit confirms your place</div>
          <div>{balanceDue(terms.balanceDueDays)}</div>
          <div>
            {terms.freeCancellationHours === 0
              ? 'No free cancellation on this trip'
              : `Free cancellation up to ${String(terms.freeCancellationHours)} hours before departure`}
          </div>
        </div>
      </section>

      {quote ? (
        <PriceCalculator slug={programme.slug} initialQuote={quote} departures={departures} />
      ) : (
        <p className={styles.failed}>We could not work out a price just now. Please try again in a moment.</p>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Next departures</h2>
        {departures ? (
          <DeparturesList departures={departures} slug={programme.slug} />
        ) : (
          <p className={styles.failed}>We could not load the dates just now. Please try again in a moment.</p>
        )}
      </section>

      {programme.highlights.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Highlights</h2>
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
            <h2 className={styles.sectionTitle}>What is included</h2>
            <ul className={styles.list}>
              {programme.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {programme.excludes.length > 0 ? (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Not included</h2>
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
          <h2 className={styles.sectionTitle}>Day by day</h2>
          <div>
            {programme.itinerary.map((day) => (
              <article key={day.dayNo} className={styles.day}>
                <div className={styles.dayNo}>Day {String(day.dayNo)}</div>
                <div>
                  <div className={styles.dayTitle}>{day.title.en}</div>
                  {day.body ? <p className={styles.dayBody}>{day.body.en}</p> : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>What travellers said</h2>
        {reviews ? (
          <ReviewsList reviews={reviews} />
        ) : (
          <p className={styles.failed}>
            We could not load the reviews just now. Please try again in a moment.
          </p>
        )}
      </section>

      {programme.guide ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Your guide</h2>
          <div className={styles.card}>
            <div className={styles.dayTitle}>{programme.guide.name}</div>
            <p className={styles.muted}>
              Speaks {programme.guide.languages.join(', ')}
              {programme.guide.rating === null
                ? ''
                : ` · rated ${programme.guide.rating.toFixed(1)} by travellers`}
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}
