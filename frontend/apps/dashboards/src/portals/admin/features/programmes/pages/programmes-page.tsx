import { useTranslation } from 'react-i18next';
import { Link, useLoaderData } from 'react-router';

import type { ProgrammesData } from '../api';
import { ProgrammeTable } from '../components/programme-table';
import { NEW_PROGRAMME_PATH } from '../paths';
import styles from './programmes-page.module.css';

/**
 * The catalogue (`UC-S02`), which is the `programmes` section's page.
 *
 * It lists **every** programme, drafts included — this is the one screen in the product where a
 * draft is visible at all, and the website's own list is the same rows with
 * `visibleToVisitorsWhere` in front of them. The data comes from the route's loader, so there is
 * one place that knows how this page is read.
 */
export function ProgrammesPage() {
  const { t } = useTranslation();
  const { programmes } = useLoaderData<ProgrammesData>();

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('programmes.title')}</h1>
        <Link to={NEW_PROGRAMME_PATH}>{t('programmes.start')}</Link>
      </div>

      <p className={styles.note}>{t('programmes.note')}</p>

      <ProgrammeTable programmes={programmes} />
    </div>
  );
}
