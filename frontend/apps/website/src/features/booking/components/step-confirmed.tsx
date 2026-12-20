'use client';

import { formatMoney } from '@tourpass/shared';
import Link from 'next/link';

import { useState, useTransition } from 'react';

import { paymentMessage, startPayment, type CreatedBooking } from '../api';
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
 * Step four: the seats are held, and here is how to pay for them.
 *
 * **It does not say "confirmed", because it is not.** `D31 §2` is explicit that a held booking
 * becomes confirmed only through a payment event — one that arrives at the webhook, signed, long
 * after this page has sent the visitor away. The prototype's step four says "Booking confirmed"
 * the moment its form is submitted; saying that here would be the one lie a booking page must
 * not tell.
 *
 * The two buttons send **no amount**. They say `deposit` or `full`, and the server reads what
 * that comes to from the booking's own snapshot (`D7`).
 */
export function StepConfirmed({ booking, slug }: { booking: CreatedBooking; slug: string }) {
  const [refused, setRefused] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pay(choice: 'deposit' | 'full'): void {
    startTransition(async () => {
      const started = await startPayment(booking.ref, choice);

      if ('checkoutUrl' in started) {
        // The provider's own page. Replacing rather than pushing: coming "back" to a checkout
        // that has already been used is a dead end, and the return page is where to land.
        window.location.assign(started.checkoutUrl);
        return;
      }

      setRefused(paymentMessage(started));
    });
  }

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
        Nothing has been charged yet. The seats are yours until the time above; after that they go back and
        somebody else can take them.
      </p>

      <div className={styles.pay}>
        <button
          type="button"
          className={styles.payNow}
          disabled={pending}
          onClick={() => {
            pay('deposit');
          }}
        >
          Pay the deposit · {formatMoney(booking.depositMinor, booking.currency)}
        </button>
        <button
          type="button"
          className={styles.payAll}
          disabled={pending}
          onClick={() => {
            pay('full');
          }}
        >
          Pay in full · {formatMoney(booking.totalMinor, booking.currency)}
        </button>
      </div>

      {refused === null ? null : (
        <p className={styles.error} role="alert">
          {refused}
        </p>
      )}

      <Link className={styles.back} href={`/programs/${slug}`}>
        ← Back to the trip
      </Link>
    </section>
  );
}
