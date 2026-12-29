import { formatCairoMoment } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import type { AuditRow } from '../api';
import { whoReads } from '../audit-row';
import { AuditDiff } from './audit-diff';
import styles from './audit-list.module.css';

/**
 * The log, newest first (`UC-S23`).
 *
 * **One `<details>` per row**, so the list reads as a list and the before/after opens where the
 * reader is. A separate detail page would mean a second request and losing the filters to come
 * back to; a modal would mean the same screen at 390px with less room.
 *
 * Every row answers criterion 2 in full: who, when, from which address, and what changed.
 */
export function AuditList({ rows }: { rows: readonly AuditRow[] }) {
  const { t } = useTranslation();
  const language = useLanguage();

  if (rows.length === 0) return <p className={styles.none}>{t('audit.none')}</p>;

  return (
    <ol className={styles.list}>
      {rows.map((row) => (
        <li className={styles.item} key={row.id}>
          <details className={styles.entry}>
            <summary className={styles.summary}>
              <span className={styles.action} dir="ltr">
                {row.action}
              </span>
              <span className={styles.who}>{whoReads(row, t)}</span>
              <span className={styles.when}>{formatCairoMoment(row.createdAt, language)}</span>
            </summary>

            <dl className={styles.facts}>
              <dt className={styles.term}>{t('audit.detail.entity')}</dt>
              <dd className={styles.fact} dir="ltr">
                {row.entityId === null ? row.entity : `${row.entity} · ${row.entityId}`}
              </dd>

              <dt className={styles.term}>{t('audit.detail.ip')}</dt>
              {/*
                `dir="ltr"`, because an address reads backwards inside an Arabic paragraph — and
                null is a real answer: a job has no address, which is not the same as one we did
                not record.
              */}
              <dd className={styles.fact} dir="ltr">
                {row.ip ?? t('audit.detail.noIp')}
              </dd>
            </dl>

            <AuditDiff after={row.after} before={row.before} />
          </details>
        </li>
      ))}
    </ol>
  );
}
