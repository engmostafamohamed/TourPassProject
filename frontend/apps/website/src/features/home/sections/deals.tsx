import { formatMoney, formatNumber, pickText, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { DealOffer } from '../api';
import { Link } from '@/i18n/navigation';
import { Section, SectionGrid } from './section';
import styles from './deals.module.css';

/**
 * The deals running now, with the amount and not only the percentage.
 *
 * Both prices come from the API already computed: the browser decides no money (D7), and the
 * rounding is the pricing module's, the same one the golden file is checked against. Since
 * `TP-39` they also arrive in the currency the visitor is reading, converted by the same
 * module — a page that converted them itself would hold a rate, which is the one thing it may
 * not do.
 *
 * "9 seats left at this price" is printed only when the deal really is limited — `seatsLeft`
 * is null when it is not, and inventing a number there would be the kind of pressure that is
 * both false and, in several places, unlawful.
 */
export async function DealsSection({ offers }: { offers: DealOffer[] }) {
  if (offers.length === 0) return null;

  const locale = (await getLocale()) as Language;
  const t = await getTranslations('home');

  return (
    <Section kicker={t('dealsKicker')} title={t('dealsTitle')}>
      <SectionGrid>
        {offers.map((offer) => (
          <Link key={offer.programmeSlug} href={`/programs/${offer.programmeSlug}`} className={styles.deal}>
            <span className={styles.off}>−{formatNumber(offer.offPct, locale)}%</span>
            <h3 className={styles.title}>{pickText(offer.programmeTitle, locale)}</h3>

            <p className={styles.prices}>
              <span className={styles.was}>{formatMoney(offer.wasMinor, offer.currency, locale)}</span>
              <span className={styles.now}>{formatMoney(offer.nowMinor, offer.currency, locale)}</span>
            </p>

            {offer.seatsLeft === null ? null : (
              <p className={styles.seats}>
                {t('dealsSeatsLeftCount', { count: formatNumber(offer.seatsLeft, locale) })}
              </p>
            )}
          </Link>
        ))}
      </SectionGrid>
    </Section>
  );
}
