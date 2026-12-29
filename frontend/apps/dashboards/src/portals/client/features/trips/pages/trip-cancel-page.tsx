import { formatDay, formatMoney, pickText } from '@tourpass/shared';
import { Button, ErrorMessage } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';
import { Link, useLoaderData } from 'react-router';

import { tripPath } from '@/portals/client/features/trips';

import type { CancellationPreview, CancelledTrip } from '../api';
import { cancelTrip } from '../api';
import { CancelPreview } from '../components/cancel-preview';
import { cancellationProblemKey } from '../refund-message';
import styles from './trip-cancel-page.module.css';

/**
 * Cancelling one trip (`UC-B13`, `TP-52`).
 *
 * **Read, then confirm, and the reading comes from the loader.** Criterion 1 asks that the refund
 * be seen *before* confirming, so the figure is fetched before the page renders — there is no
 * moment at which the button exists and the amount does not.
 *
 * **A trip that cannot be cancelled still renders.** `problem` says why, beside the trip it is
 * about, and no confirm button is drawn — criterion 4's *"self-service cancellation is not
 * offered"*. The route refuses it again with `409` whatever this page draws: hiding the button is
 * the courtesy, never the control (`PayBalanceButton` is the same arrangement).
 *
 * **Confirming replaces the page rather than navigating away.** What was given back, and the
 * credit note's number, are only in this response: sending the person back to the trip would show
 * them a cancelled booking and leave them to work out whether any money is coming.
 */
export function TripCancelPage() {
  const preview = useLoaderData<CancellationPreview | null>();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [done, setDone] = useState<CancelledTrip | null>(null);
  const language = useLanguage();

  if (preview === null) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>{t('trip.missingTitle')}</h1>
        <p className={styles.missing}>{t('trip.missingBody')}</p>
      </main>
    );
  }

  const money = (minor: number) => formatMoney(minor, preview.currency, language);

  if (done !== null) {
    return (
      <main className={styles.page}>
        <p className={styles.ref}>{done.ref}</p>
        <h1 className={styles.title}>{t('cancel.doneTitle')}</h1>
        <div className={styles.done}>
          <p>
            {done.refundMinor > 0
              ? t('cancel.doneRefund', { amount: money(done.refundMinor) })
              : t('cancel.doneNoRefund')}
          </p>
          {done.creditNoteNumber !== null && (
            <p className={styles.doneDetail}>
              {t('cancel.doneCreditNote', { number: done.creditNoteNumber })}
            </p>
          )}
          {/* Said only when it is true: the policy owed more than the provider could send back,
              which happens when a payment came in by cash or the provider refused. Staying quiet
              about it would leave somebody waiting for money that is not on its way. */}
          {done.refundSentMinor < done.refundMinor && (
            <p className={styles.doneDetail}>
              {t('cancel.doneByHand', { amount: money(done.refundMinor - done.refundSentMinor) })}
            </p>
          )}
        </div>
        <Link className={styles.back} to={tripPath(done.ref)}>
          {t('cancel.backToTrip')}
        </Link>
      </main>
    );
  }

  const confirm = async (): Promise<void> => {
    setBusy(true);
    setFailed(null);

    try {
      setDone(await cancelTrip(preview.ref));
    } catch (error) {
      setBusy(false);
      // A 409 means the trip moved under us — somebody cancelled it in another tab, or it
      // started between opening this page and pressing the button. The server's own reason is
      // what is shown, because "try again" is wrong advice for both.
      setFailed(cancellationProblemKey(problemOf(error)));
    }
  };

  return (
    <main className={styles.page}>
      <p className={styles.ref}>{preview.ref}</p>
      <h1 className={styles.title}>{t('cancel.title')}</h1>
      <p className={styles.trip}>
        {t('cancel.trip', {
          programme: pickText(preview.programmeTitle, language),
          day: formatDay(preview.startDate, language, 'full'),
        })}
      </p>

      {preview.problem === null ? (
        <>
          <CancelPreview preview={preview} />
          <p className={styles.warning}>{t('cancel.warning')}</p>
          <div className={styles.actions}>
            <Button
              busy={busy}
              busyLabel={t('cancel.confirming')}
              onClick={() => {
                void confirm();
              }}
              type="button"
            >
              {t('cancel.confirm')}
            </Button>
            <ErrorMessage>{failed === null ? '' : t(failed)}</ErrorMessage>
            <Link className={styles.back} to={tripPath(preview.ref)}>
              {t('cancel.keepTrip')}
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className={styles.problem}>{t(cancellationProblemKey(preview.problem))}</p>
          <Link className={styles.back} to={tripPath(preview.ref)}>
            {t('cancel.backToTrip')}
          </Link>
        </>
      )}
    </main>
  );
}

/** The server's own reason for refusing, when it gave one. */
function problemOf(error: unknown): string {
  const details = (error as { details?: { problem?: unknown } }).details;

  return typeof details?.problem === 'string' ? details.problem : 'not_cancellable';
}
