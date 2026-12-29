import { formatMoney, formatNumber, pickText } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useLanguage } from '@/platform/i18n/use-language';

import type { AdminProgrammeListItem } from '../api';
import { programmePathFor } from '../paths';
import styles from './programme-table.module.css';

/**
 * The catalogue as the back office sees it (`UC-S02`).
 *
 * **Every status, which is what makes a draft findable** — and the column that says whether a
 * visitor can see it is `liveOnSite`, the server's own answer, not a reading of the status here. A
 * `scheduled` programme whose moment has passed is live, and a screen that worked that out for
 * itself would be a second copy of `visibility.ts`.
 */
export function ProgrammeTable({ programmes }: { programmes: readonly AdminProgrammeListItem[] }) {
  const { t } = useTranslation();
  const language = useLanguage();

  if (programmes.length === 0) {
    return <p className={styles.empty}>{t('programmes.none')}</p>;
  }

  return (
    <table className={styles.table}>
      <caption className={styles.caption}>{t('programmes.tableCaption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('programmes.columns.title')}</th>
          <th scope="col">{t('programmes.columns.status')}</th>
          <th scope="col">{t('programmes.columns.days')}</th>
          <th scope="col">{t('programmes.columns.nights')}</th>
          <th scope="col">{t('programmes.columns.price')}</th>
          <th scope="col">{t('programmes.columns.live')}</th>
        </tr>
      </thead>
      <tbody>
        {programmes.map((programme) => (
          <tr key={programme.id}>
            <th scope="row" className={styles.name}>
              <Link to={programmePathFor(programme.id)}>{pickText(programme.title, language)}</Link>
              {/* The address itself, because it is the thing that must not change by accident. */}
              <span className={styles.slug} dir="ltr">
                /{programme.slug}
              </span>
            </th>
            <td>{t(`programmes.status.${programme.status}`)}</td>
            {/* Two columns rather than one sentence, because "1 days, 0 nights" needs a plural
                and this app's message files cannot carry one: the catalogue guard asserts English
                and Arabic hold the *same* keys, while Arabic needs six plural forms to English's
                two. A number under a heading needs none. */}
            <td>{formatNumber(programme.days, language)}</td>
            <td>{formatNumber(programme.nights, language)}</td>
            <td>{formatMoney(programme.basePriceMinor, programme.currency, language)}</td>
            <td>{t(programme.liveOnSite ? 'programmes.live' : 'programmes.notLive')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
