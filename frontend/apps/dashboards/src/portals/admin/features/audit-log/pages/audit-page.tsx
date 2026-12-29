import { useTranslation } from 'react-i18next';
import { Link, useLoaderData } from 'react-router';

import type { AuditLogView } from '../api';
import { searchFrom } from '../api';
import { AuditFilters } from '../components/audit-filters';
import { AuditList } from '../components/audit-list';
import { SETTINGS_PATH } from '@/portals/admin/core/layout';

import { AUDIT_PATH } from '../paths';
import styles from './audit-page.module.css';

/**
 * The activity log (`UC-S23`): who changed what, when, and from where.
 *
 * **Everything is read from the address**, so this page holds no state of its own: the filters
 * are a `GET` form that submits to itself and the next page is a link carrying a cursor. That is
 * what makes a view shareable, what makes the back button work, and what makes the whole screen
 * a function of its URL — which is how its spec reads it.
 *
 * **There is no page count and no total**, because the endpoint offers neither: `audit_log` is
 * written to while it is being read, so a count would be stale before it rendered and
 * `count(*)` would scan the largest table in the database on every page.
 */
export function AuditPage() {
  const { t } = useTranslation();
  const { filters, page, staff } = useLoaderData<AuditLogView>();

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('audit.title')}</h1>
        <Link to={SETTINGS_PATH}>{t('audit.toSettings')}</Link>
      </div>

      <p className={styles.note}>{t('audit.note')}</p>

      <AuditFilters
        actions={[...new Set(page.rows.map((row) => row.action))]}
        entities={[...new Set(page.rows.map((row) => row.entity))]}
        filters={filters}
        staff={staff}
      />

      <AuditList rows={page.rows} />

      {/*
        One link, and only when there is more. The cursor replaces the one in the address and
        every filter is carried with it, so "next" means the next page of *this* list — a cursor
        belongs to one filtered list and means nothing in another.
      */}
      {page.nextCursor === null ? null : (
        <Link
          className={styles.more}
          to={{ pathname: AUDIT_PATH, search: searchFrom({ ...filters, cursor: page.nextCursor }) }}
        >
          {t('audit.more')}
        </Link>
      )}
    </div>
  );
}
