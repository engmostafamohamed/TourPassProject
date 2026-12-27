import { CancellationPreviewReason } from '@tourpass/api-client/client/models';
import { describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { CANCEL_MESSAGE_KEYS, cancellationProblemKey, refundReasonKey } from './refund-message';

/**
 * `TP-52`. Which sentence a refund reason and a refusal earn.
 *
 * **`messages.spec.ts` cannot see any of these keys**, because the page writes
 * `t(refundReasonKey(preview.reason))` — neither a literal nor a template, so the catalogue guard
 * is blind to every one of them and a missing one would print `cancel.reason.tier` on a live page
 * in the one language nobody checked. The same blindness `TP-46` found with the voucher messages
 * and `TP-425` with the reset codes; the same answer, because the map is data: read it against
 * both catalogues directly.
 */

const look = (catalogue: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>((at, step) => (at as Record<string, unknown> | undefined)?.[step], catalogue);

describe('TP-52: the sentence a refund reason earns', () => {
  it('answers every reason the contract can send', () => {
    // The list is the contract's, so a fifth reason added to `REFUND_REASONS` on the server
    // arrives here as a failing test rather than as a key path on somebody's screen.
    for (const reason of Object.values(CancellationPreviewReason)) {
      expect(refundReasonKey(reason)).toMatch(/^cancel\.reason\./);
    }
  });

  it('gives each reason its own sentence, because they are not interchangeable', () => {
    const keys = Object.values(CancellationPreviewReason).map((reason) => refundReasonKey(reason));

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('names the three refusals the server can give', () => {
    expect(cancellationProblemKey('already_cancelled')).toBe('cancel.problem.alreadyCancelled');
    expect(cancellationProblemKey('trip_started')).toBe('cancel.problem.tripStarted');
    expect(cancellationProblemKey('not_cancellable')).toBe('cancel.problem.notCancellable');
  });

  it('falls back to a sentence rather than printing a key for a refusal nobody has words for', () => {
    expect(cancellationProblemKey('something_nobody_has_written')).toBe('cancel.problem.notCancellable');
  });
});

describe('TP-52: both catalogues answer every key', () => {
  it.each(CANCEL_MESSAGE_KEYS)('%s is written in English and Arabic', (key) => {
    expect(look(en, key), `English is missing ${key}`).toBeTypeOf('string');
    expect(look(ar, key), `Arabic is missing ${key}`).toBeTypeOf('string');
  });

  it('fills the same placeholders in both languages', () => {
    // A placeholder written in one language and not the other renders `{{hours}}` verbatim to
    // whoever reads that language — green in every other test, and visible only to a customer.
    for (const key of CANCEL_MESSAGE_KEYS) {
      const english = String(look(en, key));
      const arabic = String(look(ar, key));

      expect(placeholders(arabic), `${key} does not fill the same placeholders`).toEqual(
        placeholders(english),
      );
    }
  });
});

/** Every `{{name}}` in a message, in order, so two languages can be compared. */
const placeholders = (message: string): string[] =>
  [...message.matchAll(/\{\{(\w+)\}\}/g)].map((found) => found[1] ?? '').sort();
