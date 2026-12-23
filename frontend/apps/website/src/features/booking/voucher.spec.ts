import { LANGUAGES } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { MESSAGES } from '../../test/intl';
import { VOUCHER_MESSAGE_KEYS, voucherMessageKey } from './voucher';

describe('TP-46 what to say about a voucher', () => {
  it('TP-46 gives each refusal its own message', () => {
    const keys = Object.values(VOUCHER_MESSAGE_KEYS);

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('TP-46 names the six reasons the API answers', () => {
    // The list the contract publishes (`VOUCHER_REFUSALS`). A reason with no message would print
    // a key path on the page, which is the next most likely way this breaks.
    expect(Object.keys(VOUCHER_MESSAGE_KEYS).sort()).toEqual([
      'expired',
      'inactive',
      'not_found',
      'scope_not_supported',
      'used_up',
      'wrong_programme',
    ]);
  });

  it('TP-46 explains why, rather than saying "not valid" six times', () => {
    expect(voucherMessageKey('expired')).toBe('voucherExpired');
    expect(voucherMessageKey('used_up')).toBe('voucherUsedUp');
    expect(voucherMessageKey('wrong_programme')).toBe('voucherWrongProgramme');
  });

  it('TP-46 falls back to one true sentence for a reason it has never heard of', () => {
    expect(voucherMessageKey('something-a-newer-api-answers')).toBe('voucherNotFound');
  });

  /**
   * `messages.spec.ts` cannot see these, and that is why they are checked here.
   *
   * It reads the components as text and finds `t('key')` and `` t(`a${b}c`) ``. This component
   * writes `t(voucherMessageKey(refusal))`, which is neither — so the six keys are invisible to the
   * catalogue guard, and a missing one would print `booking.voucherExpired` on a live page in the
   * one language nobody checked. The map is data, so it can simply be read against the catalogues,
   * which is a better check than any text scan.
   */
  it.each(LANGUAGES)('TP-46 has every refusal message written in %s', (language) => {
    const booking = MESSAGES[language]['booking'] as Record<string, string>;
    const missing = Object.values(VOUCHER_MESSAGE_KEYS).filter((key) => !booking[key]?.trim());

    expect(missing).toEqual([]);
  });
});
