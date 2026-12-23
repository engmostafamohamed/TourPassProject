import { formatDay, formatNumber, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { Departures } from '../api';
import { Link } from '@/i18n/navigation';
import styles from './departures-list.module.css';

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
export async function DeparturesList({ departures, slug }: { departures: Departures; slug: string }) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('programmes');

  if (departures.onRequest) {
    return <p className={styles.note}>{t('onRequest')}</p>;
  }

  if (departures.paused) {
    return <p className={styles.note}>{t('paused')}</p>;
  }

  if (departures.items.length === 0) {
    return <p className={styles.note}>{t('noDeparture')}</p>;
  }

  return (
    <div className={styles.list}>
      {departures.items.map((departure) => (
        <div key={departure.date} className={styles.row}>
          <span className={styles.date}>{formatDay(departure.date, locale, 'weekday')}</span>

          {departure.guaranteed ? <span className={styles.badge}>{t('guaranteed')}</span> : null}

          <span className={departure.seatsLeft <= FEW_SEATS ? styles.low : styles.seats}>
            {departure.full
              ? t('full')
              : departure.seatsLeft === 1
                ? t('seatsLeftOne')
                : t('seatsLeftMany', { count: formatNumber(departure.seatsLeft, locale) })}
          </span>

          {departure.waitlistOpen ? (
            // The form itself lives in step one of the booking flow (`TP-47`), where the visitor
            // has already said how many are travelling — which is the one thing the waitlist has
            // to know and this page has never asked. A second copy of it here would be a second
            // copy of the rule about who may wait.
            <Link className={`${styles.action} ${styles.waitlist}`} href={`/book/${slug}`}>
              {t('joinWaitlist')}
            </Link>
          ) : departure.full ? null : (
            <Link className={`${styles.action} ${styles.book}`} href={`/book/${slug}`}>
              {t('book')}
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
