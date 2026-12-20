'use client';

import { formatMoney } from '@tourpass/shared';
import Link from 'next/link';
import { useEffect, useState } from 'react';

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
          Your booking is confirmed
        </h1>
        <p className={styles.ref}>{status.ref}</p>
        <dl className={styles.lines}>
          <div className={styles.line}>
            <dt>Paid</dt>
            <dd>{formatMoney(status.paidMinor, status.currency)}</dd>
          </div>
          {status.outstandingMinor === 0 ? null : (
            <div className={styles.line}>
              <dt>Still to pay</dt>
              <dd>{formatMoney(status.outstandingMinor, status.currency)}</dd>
            </div>
          )}
        </dl>
        <p className={styles.note}>
          {status.outstandingMinor === 0
            ? 'Everything is paid. Your itinerary is on its way by email.'
            : 'Your seats are confirmed. The rest is due before you travel, and we will remind you.'}
        </p>
        <Link className={styles.back} href="/programs">
          Browse more trips
        </Link>
      </section>
    );
  }

  if (status.lastAttempt === 'failed') {
    return (
      <section className={styles.page} aria-labelledby="failed">
        <h1 className={styles.heading} id="failed">
          That payment did not go through
        </h1>
        <p className={styles.ref}>{status.ref}</p>
        <p className={styles.note}>
          Nothing has been charged. Your seats are still held, and you can try again — a different card often
          works where the first one did not.
        </p>
        <Link className={styles.back} href="/programs">
          Browse more trips
        </Link>
      </section>
    );
  }

  return <Waiting reference={status.ref} gaveUp={gaveUp} />;
}

/** The honest middle state: the money may have moved and we have not been told yet. */
function Waiting({ reference, gaveUp }: { reference: string; gaveUp: boolean }) {
  return (
    <section className={styles.page} aria-labelledby="waiting" aria-live="polite">
      <h1 className={styles.heading} id="waiting">
        {gaveUp ? 'We are still waiting to hear' : 'Checking your payment'}
      </h1>
      <p className={styles.ref}>{reference}</p>
      <p className={styles.note}>
        {gaveUp
          ? 'Your bank has not told us the result yet. This usually settles within a few minutes, and the confirmation goes to your email the moment it does. Nothing is charged twice if you have paid.'
          : 'Your bank is telling us the result. This takes a few seconds.'}
      </p>
      {gaveUp ? (
        <Link className={styles.back} href="/programs">
          Browse more trips
        </Link>
      ) : null}
    </section>
  );
}
