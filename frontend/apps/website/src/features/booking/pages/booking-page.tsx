import Link from 'next/link';

import type { Departures, ProgrammeAddon, ProgrammeDetail, ProgrammeQuote } from '../../programmes';
import { BookingFlow } from '../components/booking-flow';
import type { Group } from '../group';
import styles from './booking-page.module.css';

/**
 * The booking flow, steps one and two of four.
 *
 * Everything it shows is server-rendered, so a visitor sees the dates, the extras and a price
 * before any JavaScript has run, and the flow inside takes over from there. The route does the
 * asking, as every other page here does.
 */
export function BookingPage({
  programme,
  group,
  departures,
  addons,
  quote,
}: {
  programme: ProgrammeDetail;
  /** The group the form opens on, already inside the trip's own limits. */
  group: Group;
  /** Already asked with `group`'s seats, so each date's `fitsGroup` is right on the first paint. */
  departures: Departures;
  addons: ProgrammeAddon[];
  quote: ProgrammeQuote;
}) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.back} href={`/programs/${programme.slug}`}>
          ← Back to the trip
        </Link>
        <h1 className={styles.title}>{programme.title.en}</h1>
      </header>

      <BookingFlow
        slug={programme.slug}
        initialGroup={group}
        initialDepartures={departures}
        initialAddons={addons}
        initialQuote={quote}
      />
    </div>
  );
}
