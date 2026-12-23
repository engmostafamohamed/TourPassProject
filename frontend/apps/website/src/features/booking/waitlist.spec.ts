import { LANGUAGES } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { MESSAGES } from '../../test/intl';
import { WAITLIST_MESSAGE_KEYS, waitlistMessageKey } from './waitlist';

describe('TP-47 what to say when the waitlist refuses', () => {
  it('TP-47 gives each refusal its own message', () => {
    const keys = Object.values(WAITLIST_MESSAGE_KEYS);

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('TP-47 tells somebody there is room rather than that something failed', () => {
    // The one refusal that is good news. Folded into the fallback it would read as an error, and
    // the visitor would stay on a form instead of going to book the seat that just appeared.
    expect(waitlistMessageKey('WAITLIST_NOT_NEEDED')).toBe('waitlistNotNeeded');
    expect(waitlistMessageKey('WAITLIST_NOT_NEEDED')).not.toBe(waitlistMessageKey('INTERNAL'));
  });

  it('TP-47 names every code the endpoint can answer with', () => {
    expect(Object.keys(WAITLIST_MESSAGE_KEYS).sort()).toEqual([
      'DEPARTURE_CLOSED',
      'NOT_FOUND',
      'RATE_LIMITED',
      'VALIDATION_FAILED',
      'WAITLIST_NOT_NEEDED',
    ]);
  });

  it('TP-47 falls back to one true sentence for anything else', () => {
    // A 500, a dropped connection, or a code a newer API answers with. Printing the code itself
    // at a traveller is the alternative.
    expect(waitlistMessageKey('INTERNAL')).toBe('waitlistFailed');
    expect(waitlistMessageKey('something-a-newer-api-answers')).toBe('waitlistFailed');
  });

  /**
   * `messages.spec.ts` cannot see these, the same way it could not see `TP-46`'s six.
   *
   * It reads the components as text and finds `t('key')` and `` t(`a${b}c`) ``. The panel writes
   * `t(waitlistMessageKey(code))`, which is neither, so a missing message would print
   * `booking.waitlistDateClosed` on a live page in the one language nobody checked.
   */
  it.each(LANGUAGES)('TP-47 has every refusal message written in %s', (language) => {
    const booking = MESSAGES[language]['booking'] as Record<string, string>;
    const keys = [...Object.values(WAITLIST_MESSAGE_KEYS), 'waitlistFailed'];

    expect(keys.filter((key) => !booking[key]?.trim())).toEqual([]);
  });
});
