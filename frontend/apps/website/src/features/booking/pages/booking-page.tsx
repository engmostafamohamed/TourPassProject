import Link from 'next/link';

import type { Departures, ProgrammeDetail, ProgrammeQuote } from '../../programmes';
import { StepDateAndTravellers } from '../components/step-date-travellers';
import type { Group } from '../group';
import { BOOKING_STEPS } from '../steps';
import styles from './booking-page.module.css';

/**
 * The booking flow: step one of four.
 *
 * Everything it shows is server-rendered, so a visitor sees the dates and a price before any
 * JavaScript has run, and the step inside takes over from there. The route does the asking, as
 * every other page here does.
 */
export function BookingPage({
  programme,
  group,
  departures,
  quote,
}: {
  programme: ProgrammeDetail;
  /** The group the form opens on, already inside the trip's own limits. */
  group: Group;
  /** Already asked with `group`'s seats, so each date's `fitsGroup` is right on the first paint. */
  departures: Departures;
  quote: ProgrammeQuote;
}) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.back} href={`/programs/${programme.slug}`}>
          ← Back to the trip
        </Link>
        <h1 className={styles.title}>{programme.title.en}</h1>
        <ol className={styles.steps}>
          {BOOKING_STEPS.map((step, index) => (
            <li key={step} className={index === 0 ? styles.stepNow : styles.step}>
              <span className={styles.stepNo}>{index + 1}</span> {step}
            </li>
          ))}
        </ol>
      </header>

      <StepDateAndTravellers
        slug={programme.slug}
        initialGroup={group}
        initialDepartures={departures}
        initialQuote={quote}
      />
    </div>
  );
}
