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

describe('the refund tiers a programme publishes', () => {
  it('is empty when a programme sets none, which is every programme the prototype ships', () => {
    expect(bookingTermsOf(programme).refundTiers).toEqual([]);
  });

  it('reads the tiers a programme does set', () => {
    const policy = {
      rules: [
        { days: 14, pct: 50 },
        { days: 30, pct: 100 },
      ],
    };

    expect(bookingTermsOf({ ...programme, policy }).refundTiers).toEqual([
      { days: 30, pct: 100 },
      { days: 14, pct: 50 },
    ]);
  });

  it('drops an entry the column has no shape to refuse', () => {
    // `policy` is jsonb, so a row can arrive from a migration or by hand with anything in it.
    // The admin enforces these bounds on the way in; this is the reading end saying the same.
    const policy = {
      rules: [
        { days: 7, pct: 25 },
        { days: -1, pct: 50 },
        { days: 10, pct: 140 },
        { days: 10, pct: -5 },
        { days: '14', pct: 50 },
        { days: 14 },
        null,
        'free',
      ],
    };

    expect(bookingTermsOf({ ...programme, policy }).refundTiers).toEqual([{ days: 7, pct: 25 }]);
  });

  it.each([{ rules: 'none' }, { rules: null }, {}, null])(
    'reads an unusable tier list as no tiers: %j',
    (policy) => {
      expect(bookingTermsOf({ ...programme, policy }).refundTiers).toEqual([]);
    },
  );

  it('keeps a tier that gives nothing back, because nought is a real policy step', () => {
    const policy = { rules: [{ days: 0, pct: 0 }] };

    expect(bookingTermsOf({ ...programme, policy }).refundTiers).toEqual([{ days: 0, pct: 0 }]);
  });
});
