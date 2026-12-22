'use client';

import { formatMoney, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Link } from '@/i18n/navigation';

import { fetchPaymentStatus, type PaymentStatus } from '../api';
import styles from './payment-return-page.module.css';

/** How long to wait for the webhook before saying so. Paymob's own callback is usually seconds. */
const ATTEMPTS = 10;
const EVERY_MS = 1_500;

/**
 * Where a visitor lands after paying.
 *
 * **It believes nothing it was sent with.** Paymob redirects the browser here with the result
 * in the query string, and their own documentation says of it: *"Don't use the transaction
 * response callback to update your order status."* Anyone can open this URL with
 * `?success=true` in it. So the page ignores every parameter except the reference and asks the
 * API what the **webhook** has made true.
 *
 * It polls, because the two arrive in a race: the browser redirect is often faster than the
 * server-to-server callback, so the first answer is frequently "still pending" and that is not
 * a failure. After fifteen seconds it stops and says where the answer will be instead of
 * spinning for ever — a page that never resolves is worse than one that admits it does not know.
 */
export function PaymentReturnPage({ reference }: { reference: string }) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let live = true;
    let tries = 0;

    const ask = async (): Promise<void> => {
      const answer = await fetchPaymentStatus(reference);
      if (!live) return;

      if (answer) setStatus(answer);
      tries += 1;

      // Stop as soon as the webhook has settled it either way.
      if (answer?.status === 'confirmed' || answer?.lastAttempt === 'failed') return;
      if (tries >= ATTEMPTS) {
        setGaveUp(true);
        return;
      }

      setTimeout(() => void ask(), EVERY_MS);
    };

    void ask();

    return () => {
      live = false;
    };
  }, [reference]);

  if (status === null) {
    return <Waiting reference={reference} gaveUp={gaveUp} />;
  }

  if (status.status === 'confirmed') {
    return (
      <section className={styles.page} aria-labelledby="paid">
        <h1 className={styles.heading} id="paid">
          {t('confirmedTitle')}
        </h1>
        <p className={styles.ref}>{status.ref}</p>
        <dl className={styles.lines}>
          <div className={styles.line}>
            <dt>{t('paid')}</dt>
            <dd>{formatMoney(status.paidMinor, status.currency, locale)}</dd>
          </div>
          {status.outstandingMinor === 0 ? null : (
            <div className={styles.line}>
              <dt>{t('stillToPay')}</dt>
              <dd>{formatMoney(status.outstandingMinor, status.currency, locale)}</dd>
            </div>
          )}
        </dl>
        <p className={styles.note}>{status.outstandingMinor === 0 ? t('allPaid') : t('depositPaid')}</p>
        <Link className={styles.back} href="/programs">
          {t('browseMoreTrips')}
        </Link>
      </section>
    );
  }

  if (status.lastAttempt === 'failed') {
    return (
      <section className={styles.page} aria-labelledby="failed">
        <h1 className={styles.heading} id="failed">
          {t('failedTitle')}
        </h1>
        <p className={styles.ref}>{status.ref}</p>
        <p className={styles.note}>{t('failedBody')}</p>
        <Link className={styles.back} href="/programs">
          {t('browseMoreTrips')}
        </Link>
      </section>
    );
  }

  return <Waiting reference={status.ref} gaveUp={gaveUp} />;
}

/** The honest middle state: the money may have moved and we have not been told yet. */
function Waiting({ reference, gaveUp }: { reference: string; gaveUp: boolean }) {
  const t = useTranslations('booking');

  return (
    <section className={styles.page} aria-labelledby="waiting" aria-live="polite">
      <h1 className={styles.heading} id="waiting">
        {gaveUp ? t('waitingTitle') : t('checkingTitle')}
      </h1>
      <p className={styles.ref}>{reference}</p>
      <p className={styles.note}>{gaveUp ? t('waitingBody') : t('checkingBody')}</p>
      {gaveUp ? (
        <Link className={styles.back} href="/programs">
          {t('browseMoreTrips')}
        </Link>
      ) : null}
    </section>
  );
}
