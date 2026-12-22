'use client';

import { formatCairoMoment, formatMoney, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import { useState, useTransition } from 'react';

import { Link } from '@/i18n/navigation';

import { paymentMessage, startPayment, type CreatedBooking } from '../api';
import styles from './step-confirmed.module.css';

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
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
  const [refused, setRefused] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const money = (minor: number) => formatMoney(minor, booking.currency, locale);

  function pay(choice: 'deposit' | 'full'): void {
    startTransition(async () => {
      const started = await startPayment(booking.ref, choice);

      if ('checkoutUrl' in started) {
        // The provider's own page. Replacing rather than pushing: coming "back" to a checkout
        // that has already been used is a dead end, and the return page is where to land.
        window.location.assign(started.checkoutUrl);
        return;
      }

      const why = paymentMessage(started);
      setRefused('key' in why ? t(why.key) : why.title);
    });
  }

  return (
    <section className={styles.done} aria-labelledby="booking-held">
      <h2 className={styles.heading} id="booking-held">
        {t('seatsHeld')}
      </h2>

      <p className={styles.ref}>
        <span className={styles.refLabel}>{t('yourReference')}</span>
        <strong className={styles.refValue}>{booking.ref}</strong>
      </p>

      <dl className={styles.lines}>
        <div className={styles.line}>
          <dt>{t('total')}</dt>
          <dd>{money(booking.totalMinor)}</dd>
        </div>
        <div className={styles.line}>
          <dt>{t('depositToConfirm')}</dt>
          <dd>{money(booking.depositMinor)}</dd>
        </div>
        {booking.heldUntil === null ? null : (
          <div className={styles.line}>
            <dt>{t('heldUntil')}</dt>
            <dd>{formatCairoMoment(booking.heldUntil, locale)}</dd>
          </div>
        )}
      </dl>

      <p className={styles.note}>{t('nothingChargedYet')}</p>

      <div className={styles.pay}>
        <button
          type="button"
          className={styles.payNow}
          disabled={pending}
          onClick={() => {
            pay('deposit');
          }}
        >
          {t('payDeposit', { amount: money(booking.depositMinor) })}
        </button>
        <button
          type="button"
          className={styles.payAll}
          disabled={pending}
          onClick={() => {
            pay('full');
          }}
        >
          {t('payInFull', { amount: money(booking.totalMinor) })}
        </button>
      </div>

      {refused === null ? null : (
        <p className={styles.error} role="alert">
          {refused}
        </p>
      )}

      <Link className={styles.back} href={`/programs/${slug}`}>
        {t('backToTrip')}
      </Link>
    </section>
  );
}
