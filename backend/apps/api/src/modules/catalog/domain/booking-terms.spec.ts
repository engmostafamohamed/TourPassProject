import { describe, expect, it } from 'vitest';

import { bookingTermsOf } from './booking-terms.js';

const programme = { depositPct: 20, balanceDueDays: 2, policy: {} };

describe('the terms shown before booking', () => {
  it('uses the programme deposit and balance as they are stored', () => {
    expect(bookingTermsOf({ ...programme, depositPct: 30, balanceDueDays: 21 })).toMatchObject({
      depositPct: 30,
      balanceDueDays: 21,
    });
  });

  it("falls back to the prototype's 24 hours when a programme sets no policy", () => {
    expect(bookingTermsOf(programme).freeCancellationHours).toBe(24);
  });

  it('uses the programme policy when it has one', () => {
    expect(bookingTermsOf({ ...programme, policy: { freeH: 48 } }).freeCancellationHours).toBe(48);
  });

  it('allows no free cancellation at all, which is not the same as unset', () => {
    expect(bookingTermsOf({ ...programme, policy: { freeH: 0 } }).freeCancellationHours).toBe(0);
  });

  // `null` and `'24'` are the dangerous ones: `Number()` turns the first into 0 and the
  // second into a number, so a coercing check would read both as a real policy.
  it.each([{ freeH: 'soon' }, { freeH: '24' }, { freeH: -5 }, { freeH: null }, {}, null])(
    'ignores an unusable policy: %j',
    (policy) => {
      expect(bookingTermsOf({ ...programme, policy }).freeCancellationHours).toBe(24);
    },
  );
});
