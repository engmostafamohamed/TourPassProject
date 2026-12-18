'use client';

import { formatMoney } from '@tourpass/shared';
import Link from 'next/link';

import type { CreatedBooking } from '../api';
import styles from './step-confirmed.module.css';

/** `2027-03-06T12:00:00Z` as `Sat 6 Mar 2027, 14:00` in Cairo, which is where the trip is. */
function heldUntilLabel(instant: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(new Date(instant));
}

/**
 * Step four: the booking exists, and nothing has been paid.
 *
 * **It does not say "confirmed", because it is not.** `D31 §2` is explicit that a held booking
 * becomes confirmed only through a payment event, and `TP-45` is what takes the deposit. The
 * prototype's own step four says "Booking confirmed" — it says that because the prototype takes
 * the money on the step before, which we do not yet. Saying it here would be the one lie a
 * booking page must not tell.
 *
 * So this page says what is true: the seats are held, this is the reference, this is what is
 * owed, and this is when the seats go back if nobody pays.
 */
export function StepConfirmed({ booking, slug }: { booking: CreatedBooking; slug: string }) {
  return (
    <section className={styles.done} aria-labelledby="booking-held">
      <h2 className={styles.heading} id="booking-held">
        Your seats are held
      </h2>

      <p className={styles.ref}>
        <span className={styles.refLabel}>Your reference</span>
        <strong className={styles.refValue}>{booking.ref}</strong>
      </p>

      <dl className={styles.lines}>
        <div className={styles.line}>
          <dt>Total</dt>
          <dd>{formatMoney(booking.totalMinor, booking.currency)}</dd>
        </div>
        <div className={styles.line}>
          <dt>Deposit to confirm</dt>
          <dd>{formatMoney(booking.depositMinor, booking.currency)}</dd>
        </div>
        {booking.heldUntil === null ? null : (
          <div className={styles.line}>
            <dt>Held until</dt>
            <dd>{heldUntilLabel(booking.heldUntil)}</dd>
          </div>
        )}
      </dl>

      <p className={styles.note}>
        Nothing has been charged. The seats are yours until the time above; after that they go back and
        somebody else can take them.
      </p>

      {/* `TP-45` is the deposit. Until it exists, saying "Pay now" would lead nowhere, and a
          button that leads nowhere is worse than a sentence that says what to expect. */}
      <p className={styles.note}>
        Paying the deposit online is not switched on yet. Quote your reference and we will take it from there.
      </p>

      <Link className={styles.back} href={`/programs/${slug}`}>
        ← Back to the trip
      </Link>
    </section>
  );
}
