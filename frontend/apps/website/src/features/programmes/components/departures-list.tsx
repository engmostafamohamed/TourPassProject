import type { Departures } from '../api';
import styles from './departures-list.module.css';

/** "Sat 19 Dec 2026" — the weekday matters when you are choosing a date. */
function readableDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** Below this, the prototype starts saying how few are left. */
const FEW_SEATS = 4;

/**
 * The dates a visitor can pick.
 *
 * Every date here is already bookable: the API leaves out anything past its cut-off, so there
 * is no greyed-out row to explain. A full one keeps its place and offers the waitlist instead
 * of "Book", because the date is still real and somebody may yet cancel.
 *
 * Dates are rendered in UTC on purpose. A trip date is a calendar day, not an instant (D12) —
 * formatting it in the reader's zone would show the day before to anyone west of London.
 */
export function DeparturesList({ departures }: { departures: Departures }) {
  if (departures.onRequest) {
    return (
      <p className={styles.note}>
        This trip runs on request. Tell us when you would like to go and we will arrange it.
      </p>
    );
  }

  if (departures.paused) {
    return (
      <p className={styles.note}>
        Bookings for this trip are paused at the moment. Ask us and we will tell you when it is running again.
      </p>
    );
  }

  if (departures.items.length === 0) {
    return (
      <p className={styles.note}>
        No departure is open right now. Ask us for a date and we will see what we can do.
      </p>
    );
  }

  return (
    <div className={styles.list}>
      {departures.items.map((departure) => (
        <div key={departure.date} className={styles.row}>
          <span className={styles.date}>{readableDate(departure.date)}</span>

          {departure.guaranteed ? <span className={styles.badge}>Guaranteed</span> : null}

          <span className={departure.seatsLeft <= FEW_SEATS ? styles.low : styles.seats}>
            {departure.full
              ? 'Full'
              : `${String(departure.seatsLeft)} seat${departure.seatsLeft === 1 ? '' : 's'} left`}
          </span>

          {departure.waitlistOpen ? (
            <a className={`${styles.action} ${styles.waitlist}`} href="#waitlist">
              Join the waitlist
            </a>
          ) : departure.full ? null : (
            <a className={`${styles.action} ${styles.book}`} href="#book">
              Book
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
