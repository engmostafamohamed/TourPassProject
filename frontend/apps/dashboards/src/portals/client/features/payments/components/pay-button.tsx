import { formatMoney } from '@tourpass/shared';
import { Button, ErrorMessage } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import { startBalancePayment } from '../api';
import styles from './pay-button.module.css';

export interface PayBalanceButtonProps {
  bookingRef: string;
  /** What is still owed, as the server worked it out. Never a figure computed here. */
  amountMinor: number;
  currency: string;
}

/**
 * "Pay the balance" (`UC-B11`, `TP-50`).
 *
 * **The rule about when it is hidden lives here, not in the page.** Criterion 3 is *"given
 * nothing is owed, then the pay button is hidden"*, and a condition written at each call site is
 * a condition the second call site forgets. A trip that owes nothing renders nothing at all —
 * not a disabled button, which would invite the question *why can I not pay?* on a trip that is
 * already paid.
 *
 * Hiding it is the courtesy, never the control: the route refuses a settled trip with `409`
 * whatever this draws (`acceptsPayment`, `amountFor`). The frontend does not decide what may be
 * charged.
 *
 * `bookingRef` rather than `ref`, because `ref` on a React component means something else and a
 * prop that shadows it is a trap for whoever edits this next.
 */
export function PayBalanceButton({ bookingRef, amountMinor, currency }: PayBalanceButtonProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const language = useLanguage();

  if (amountMinor <= 0) return null;

  const pay = async (): Promise<void> => {
    setBusy(true);
    setFailed(false);

    try {
      // Assigned, not pushed: this leaves the application for the provider's own page, and the
      // way back is the `returnUrl` the API built. A router navigation would try to render
      // Paymob inside the dashboard.
      window.location.href = await startBalancePayment(bookingRef);
    } catch {
      // Deliberately not shown in detail. Whatever went wrong — the trip was settled a moment
      // ago in another tab, the provider is down, the network dropped — what the person can do
      // about it is the same, and the amount they owe is on the screen above this.
      setBusy(false);
      setFailed(true);
    }
  };

  return (
    <div className={styles.pay}>
      <Button
        busy={busy}
        busyLabel={t('pay.starting')}
        onClick={() => {
          void pay();
        }}
        type="button"
      >
        {t('pay.balance', { amount: formatMoney(amountMinor, currency, language) })}
      </Button>
      <ErrorMessage>{failed ? t('pay.failed') : ''}</ErrorMessage>
    </div>
  );
}
