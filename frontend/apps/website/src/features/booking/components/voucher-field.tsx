'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { QuotedVoucher } from '../../programmes';
import { voucherMessageKey } from '../voucher';
import styles from './voucher-field.module.css';

/**
 * Where a visitor types a voucher code (`UC-B06`).
 *
 * The prototype's own arrangement: a plain underlined "Have a promo code?" that opens a box and an
 * Apply button, with the error under it — closed by default, because most visitors have no code
 * and a box asking for one invites a hunt for a discount that does not exist.
 *
 * **It decides nothing about money.** Apply hands the code up and the page asks the server again;
 * what comes back says whether it worked and what it took off (`D7`). The box keeps a refused code
 * rather than clearing it, so a typo can be corrected instead of retyped.
 */
export function VoucherField({
  voucher,
  busy,
  onApply,
}: {
  /** What the server said about the code last asked about, or null when none has been. */
  voucher: QuotedVoucher | null;
  busy: boolean;
  onApply: (code: string) => void;
}) {
  const t = useTranslations('booking');
  const [open, setOpen] = useState(() => voucher !== null);
  const [typed, setTyped] = useState(voucher?.code ?? '');

  if (!open) {
    return (
      <button
        type="button"
        className={styles.ask}
        onClick={() => {
          setOpen(true);
        }}
      >
        {t('voucherAsk')}
      </button>
    );
  }

  // Only a refusal is shown here. A code that worked is a line in the summary above, with what it
  // took off — repeating "it worked" beside the box says less than the amount does.
  const refusal = voucher?.refusal ?? null;

  return (
    <div className={styles.field}>
      <div className={styles.row}>
        <label className={styles.visuallyHidden} htmlFor="voucher-code">
          {t('voucherLabel')}
        </label>
        <input
          id="voucher-code"
          className={styles.input}
          type="text"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          placeholder={t('voucherPlaceholder')}
          aria-describedby={refusal === null ? undefined : 'voucher-problem'}
          aria-invalid={refusal === null ? undefined : true}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
        <button
          type="button"
          className={styles.apply}
          disabled={busy || typed.trim() === ''}
          onClick={() => {
            onApply(typed.trim());
          }}
        >
          {t('voucherApply')}
        </button>
      </div>

      <p className={styles.error} id="voucher-problem" role="alert">
        {refusal === null ? '' : t(voucherMessageKey(refusal))}
      </p>
    </div>
  );
}
