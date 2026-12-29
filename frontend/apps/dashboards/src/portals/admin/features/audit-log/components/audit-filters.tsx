import { Button } from '@tourpass/ui';
import { useTranslation } from 'react-i18next';

import type { AuditFilterValues } from '../api';
import { dayOf } from '../cairo-day';
import styles from './audit-filters.module.css';

/**
 * What narrows the log (`UC-S23` criterion 1).
 *
 * **A form that submits to the address**, not a controlled component holding state: the filters
 * live in the query string so a reader can keep a view, send it to a colleague and use the
 * browser's back button — which is what somebody tracing a change actually does. A `GET` form
 * gives all of that for nothing, and it works before any JavaScript has run.
 *
 * **`action` and `entity` are text, not menus,** and that is the server's shape rather than a
 * shortcut here: a menu would need the list of actions that exist, which is `SELECT DISTINCT
 * action` over the largest table in the database. The `datalist` offers what is on this page,
 * which is where a reader's next question usually comes from anyway.
 */
export function AuditFilters({
  filters,
  actions,
  entities,
  staff,
}: {
  filters: AuditFilterValues;
  actions: readonly string[];
  entities: readonly string[];
  staff: readonly { id: string; name: string }[];
}) {
  const { t } = useTranslation();

  return (
    <form className={styles.form} method="get">
      <p className={styles.row}>
        <label className={styles.label} htmlFor="audit-actor">
          {t('audit.filters.staff')}
        </label>
        <select
          className={styles.control}
          defaultValue={filters.actorId ?? ''}
          id="audit-actor"
          name="actorId"
        >
          <option value="">{t('audit.filters.anyone')}</option>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </p>

      <p className={styles.row}>
        <label className={styles.label} htmlFor="audit-action">
          {t('audit.filters.action')}
        </label>
        <input
          className={styles.control}
          defaultValue={filters.action ?? ''}
          dir="ltr"
          id="audit-action"
          list="audit-actions"
          name="action"
        />
        <datalist id="audit-actions">
          {actions.map((action) => (
            <option key={action} value={action} />
          ))}
        </datalist>
      </p>

      <p className={styles.row}>
        <label className={styles.label} htmlFor="audit-entity">
          {t('audit.filters.entity')}
        </label>
        <input
          className={styles.control}
          defaultValue={filters.entity ?? ''}
          dir="ltr"
          id="audit-entity"
          list="audit-entities"
          name="entity"
        />
        <datalist id="audit-entities">
          {entities.map((entity) => (
            <option key={entity} value={entity} />
          ))}
        </datalist>
      </p>

      {/*
        Two days rather than one instant each, because that is how somebody asks: "the 3rd to the
        5th". The server takes an instant, so the page sends the Cairo day's own boundaries — a
        `date` input has no time zone at all, and reading it as UTC would move a reader's day by
        two hours (`D12`).
      */}
      <p className={styles.row}>
        <label className={styles.label} htmlFor="audit-from">
          {t('audit.filters.from')}
        </label>
        <input
          className={styles.control}
          defaultValue={dayOf(filters.from)}
          id="audit-from"
          name="fromDay"
          type="date"
        />
      </p>

      <p className={styles.row}>
        <label className={styles.label} htmlFor="audit-to">
          {t('audit.filters.to')}
        </label>
        <input
          className={styles.control}
          defaultValue={dayOf(filters.to)}
          id="audit-to"
          name="toDay"
          type="date"
        />
      </p>

      <p className={styles.actions}>
        <Button type="submit">{t('audit.filters.apply')}</Button>
      </p>
    </form>
  );
}
