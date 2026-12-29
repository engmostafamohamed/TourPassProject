import { useTranslation } from 'react-i18next';

import { diffRows, type Shown } from '../audit-row';
import styles from './audit-diff.module.css';

/** What the audit log writes in place of a secret. The backend's `REDACTED`, pinned on this side. */
export function AuditDiff({ before, after }: { before: unknown; after: unknown }) {
  const { t } = useTranslation();
  const rows = diffRows(before, after);

  if (rows.length === 0) return <p className={styles.none}>{t('audit.detail.noValues')}</p>;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th className={styles.head} scope="col">
            {t('audit.detail.field')}
          </th>
          <th className={styles.head} scope="col">
            {t('audit.detail.before')}
          </th>
          <th className={styles.head} scope="col">
            {t('audit.detail.after')}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr className={row.changed ? styles.changed : undefined} key={row.key}>
            <th className={styles.key} dir="ltr" scope="row">
              {row.key}
            </th>
            <Cell label={t('audit.detail.masked')} value={row.before} />
            <Cell label={t('audit.detail.masked')} value={row.after} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Cell({ value, label }: { value: Shown; label: string }) {
  if (value.kind === 'absent') return <td className={styles.absent} />;
  if (value.kind === 'masked') return <td className={styles.masked}>{label}</td>;

  // `dir="ltr"` on every value: an id, an address, a figure or a code reads backwards inside an
  // Arabic paragraph, which is the defect `TP-39` found on the live booking form.
  return (
    <td className={styles.value} dir="ltr">
      {value.text}
    </td>
  );
}
