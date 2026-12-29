import { formatCairoMoment, formatNumber } from '@tourpass/shared';
import { Button } from '@tourpass/ui';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import type { DepartureWaitlist } from '../api';
import styles from './waitlist-panel.module.css';

/**
 * One departure's waitlist (`UC-S04`, criterion 4).
 *
 * **It draws and fetches nothing**, so every rule below can be read off rendered markup: the
 * reading and the removing are `DeparturesTable`'s, which is where the open row already lives.
 * `null` is "not read yet", which is a different thing from an empty queue and says so.
 *
 * **The order is the queue**, oldest first, and it is the order the offer job works down: it skips
 * a party larger than the seats left rather than stopping at it, so there is deliberately **no
 * position number** on a row. A party of six is not third in line behind two couples; they are not
 * in that line at all, and a number would be a promise nothing keeps (`TP-78`).
 *
 * Entries that were removed or whose offer lapsed stay in the list on purpose: one of them is the
 * row a re-join revives, because there is one entry per address per departure, ever. A `booked`
 * entry is drawn with no remove button — those seats are a booking now, and cancelling one is
 * `UC-B13` with a refund attached.
 */
export function WaitlistPanel({
  waitlist,
  onRemove,
  onClose,
}: {
  waitlist: DepartureWaitlist | null;
  onRemove: (entryId: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <section className={styles.panel} aria-label={t('programmes.dates.waitlist')}>
      <div className={styles.heading}>
        <h3 className={styles.title}>{t('programmes.dates.waitlist')}</h3>
        <Button type="button" variant="quiet" onClick={onClose}>
          {t('programmes.dates.close')}
        </Button>
      </div>

      {waitlist === null ? (
        <p className={styles.loading}>{t('programmes.dates.loadingWaitlist')}</p>
      ) : waitlist.entries.length === 0 ? (
        <p className={styles.empty}>{t('programmes.dates.noWaitlist')}</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('programmes.dates.who')}</th>
              <th scope="col">{t('programmes.dates.party')}</th>
              <th scope="col">{t('programmes.dates.joined')}</th>
              <th scope="col">{t('programmes.dates.entryStatus')}</th>
              <th scope="col">{t('programmes.dates.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {waitlist.entries.map((entry) => (
              <tr key={entry.id}>
                <td>
                  <span className={styles.name}>{entry.name}</span>
                  {/* An address and a number read backwards inside an RTL paragraph, which is the
                      same fault `TP-39` found on the traveller form and `TP-75` on an IP. */}
                  <span className={styles.contact} dir="ltr">
                    {entry.email}
                    {entry.phone === null ? '' : ` · ${entry.phone}`}
                  </span>
                </td>
                <td>{formatNumber(entry.pax, language)}</td>
                <td>{formatCairoMoment(entry.joinedAt, language)}</td>
                <td>
                  {t(`programmes.dates.entryStatuses.${entry.status}`)}
                  {entry.offerExpiresAt === null ? null : (
                    <span className={styles.until}>
                      {t('programmes.dates.heldUntil', {
                        at: formatCairoMoment(entry.offerExpiresAt, language),
                      })}
                    </span>
                  )}
                </td>
                <td>
                  {entry.status === 'booked' || entry.status === 'removed' ? null : (
                    <Button type="button" variant="quiet" onClick={() => onRemove(entry.id)}>
                      {t('programmes.dates.removeEntry')}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
