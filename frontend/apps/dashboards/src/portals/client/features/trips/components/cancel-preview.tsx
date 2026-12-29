import { formatMoney, formatNumber } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import type { CancellationPreview } from '../api';
import { refundReasonKey } from '../refund-message';
import styles from './cancel-preview.module.css';

export interface CancelPreviewProps {
  preview: CancellationPreview;
}

/**
 * The refund, before anything is confirmed — `UC-B13`, criterion 1.
 *
 * **Every figure is the server's.** `refundMinor` comes from the policy saved on the booking at
 * the time it was made (`D7`), so a programme whose free window was shortened last week does not
 * shorten the window on a trip booked under the old one. Nothing here subtracts, multiplies or
 * takes a percentage of anything: the frontend does not decide money.
 *
 * **The reason is always shown, not only when the refund is nothing.** Somebody getting everything
 * back wants to know it is because they are inside the free window — the same sentence tells them
 * the window exists and that they are inside it — and somebody getting nothing is owed an
 * explanation rather than a figure of zero (criterion 3).
 *
 * **Every number inside a sentence goes through `formatNumber`.** An Arabic page that reads
 * «خلال 24 ساعة» mixes two digit systems in one line, which is the defect `TP-103` found in an
 * Arabic email — and `i18next` interpolates with `String(value)`, so a bare number is Latin in
 * every language. `formatMoney` already does this for the figures; the prose needs it too.
 */
export function CancelPreview({ preview }: CancelPreviewProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const money = (minor: number) => formatMoney(minor, preview.currency, language);
  const count = (value: number) => formatNumber(value, language);
  const nothingBack = preview.refundMinor <= 0;

  return (
    <div className={styles.preview}>
      <div className={styles.refund}>
        <p className={styles.refundLabel}>{t('cancel.refundLabel')}</p>
        <p className={nothingBack ? styles.refundNothing : styles.refundAmount}>
          {money(preview.refundMinor)}
        </p>
      </div>

      <p className={styles.reason}>
        {t(refundReasonKey(preview.reason), {
          hours: count(preview.freeCancellationHours),
          days: count(preview.tier?.days ?? 0),
          pct: count(preview.tier?.pct ?? 0),
        })}
      </p>

      <dl className={styles.figures}>
        <div className={styles.row}>
          <dt className={styles.label}>{t('cancel.tripTotal')}</dt>
          <dd className={styles.value}>{money(preview.totalMinor)}</dd>
        </div>
        <div className={styles.row}>
          <dt className={styles.label}>{t('cancel.paidSoFar')}</dt>
          <dd className={styles.value}>{money(preview.paidMinor)}</dd>
        </div>
      </dl>
    </div>
  );
}
