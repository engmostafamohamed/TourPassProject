import { formatMoney } from '@tourpass/shared';
import Link from 'next/link';

import type { DealOffer } from '../api';
import * as copy from '../strings';
import { Section, SectionGrid } from './section';
import styles from './deals.module.css';

/**
 * The deals running now, with the amount and not only the percentage.
 *
 * Both prices come from the API already computed: the browser decides no money (D7), and the
 * rounding is the pricing module's, the same one the golden file is checked against.
 *
 * "9 seats left at this price" is printed only when the deal really is limited — `seatsLeft`
 * is null when it is not, and inventing a number there would be the kind of pressure that is
 * both false and, in several places, unlawful.
 */
export function DealsSection({ offers }: { offers: DealOffer[] }) {
  if (offers.length === 0) return null;

  return (
    <Section kicker={copy.deals.kicker} title={copy.deals.title}>
      <SectionGrid>
        {offers.map((offer) => (
          <Link key={offer.programmeSlug} href={`/programs/${offer.programmeSlug}`} className={styles.deal}>
            <span className={styles.off}>−{offer.offPct}%</span>
            <h3 className={styles.title}>{offer.programmeTitle.en}</h3>

            <p className={styles.prices}>
              <span className={styles.was}>{formatMoney(offer.wasMinor, offer.currency)}</span>
              <span className={styles.now}>{formatMoney(offer.nowMinor, offer.currency)}</span>
            </p>

            {offer.seatsLeft === null ? null : (
              <p className={styles.seats}>
                {offer.seatsLeft} seats left {copy.deals.seatsLeft}
              </p>
            )}
          </Link>
        ))}
      </SectionGrid>
    </Section>
  );
}
