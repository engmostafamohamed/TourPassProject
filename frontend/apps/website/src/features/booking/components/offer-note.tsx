import { formatCairoMoment, formatNumber, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { WaitlistOffer } from '../offer';
import styles from './offer-note.module.css';

/**
 * What a visitor who arrived from a waitlist email is told, above everything (`UC-J03`).
 *
 * Without it the form looks like any other, and that is the one thing it is not: the date they
 * are looking at reads **full** to everybody who has not been offered those seats, so this line
 * is the only explanation on the page of why it is bookable at all — and it carries a deadline,
 * which nothing else does.
 *
 * Its own component and not three lines inside the page, because it is the one piece of that
 * header with a rule in it: a party of one must not be told "1 seats", the hour matters as much
 * as the day, and a link that opened nothing has to say so without sounding like a failure. The
 * page around it is layout, and a layout is not where a rule goes to be tested.
 */
export async function OfferNote({
  offer,
  refused,
}: {
  /** The offer the link carries, or null for an ordinary visitor. */
  offer: WaitlistOffer | null;
  /** The message key for a link that opened no offer, or null. */
  refused: string | null;
}) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('booking');

  if (offer !== null) {
    const until = formatCairoMoment(offer.expiresAt, locale);

    return (
      <p className={styles.held}>
        {offer.seats === 1
          ? t('seatsHeldUntilOne', { until })
          : t('seatsHeldUntil', { count: formatNumber(offer.seats, locale), until })}
      </p>
    );
  }

  // Not an error, and not styled as one: the seats have gone back on sale, which is exactly what
  // was promised, and this visitor can still book any date with room or wait for one again.
  return refused === null ? null : <p className={styles.gone}>{t(refused)}</p>;
}
