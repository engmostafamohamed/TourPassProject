import type { CancellationPreviewReason } from '@tourpass/api-client/client/models';

/**
 * Which sentence a refund reason earns (`UC-B13`, criterion 3).
 *
 * *"Given no refund is due, then the reason is shown and saved."* Saving it is a column; showing
 * it is this. Four reasons, four sentences, because they are not interchangeable: `free_window`
 * and `tier` are good news with different arithmetic behind them, `nothing_paid` means there is
 * nothing to give back, and `window_closed` means the money is kept — and a person told only
 * *"no refund"* will write and ask which of those it was.
 *
 * A map keyed by the reason rather than a `switch`, so `refund-message.spec.ts` can read every
 * key out of it and check both catalogues answer them. `TP-46`'s voucher messages are the same
 * arrangement, for the same reason: a key built from a variable is invisible to the catalogue
 * guard, which scans for literals.
 */
const BY_REASON: Record<CancellationPreviewReason, string> = {
  free_window: 'cancel.reason.freeWindow',
  tier: 'cancel.reason.tier',
  nothing_paid: 'cancel.reason.nothingPaid',
  window_closed: 'cancel.reason.windowClosed',
};

/** Why a cancellation is refused, when it is. */
const BY_PROBLEM: Record<string, string> = {
  already_cancelled: 'cancel.problem.alreadyCancelled',
  trip_started: 'cancel.problem.tripStarted',
  not_cancellable: 'cancel.problem.notCancellable',
};

/**
 * The sentence for why the refund came to what it did.
 *
 * The type is the contract's own enum, so a fifth reason added to `REFUND_REASONS` fails to
 * compile here rather than printing its own key path on a live page.
 */
export function refundReasonKey(reason: CancellationPreviewReason): string {
  return BY_REASON[reason];
}

/** The sentence for a cancellation that is not offered. Falls back rather than printing a key. */
export function cancellationProblemKey(problem: string): string {
  return BY_PROBLEM[problem] ?? 'cancel.problem.notCancellable';
}

/** Every key these maps can produce, for the spec that checks both catalogues answer them. */
export const CANCEL_MESSAGE_KEYS = [...Object.values(BY_REASON), ...Object.values(BY_PROBLEM)];
