import { describe, expect, it } from 'vitest';

import {
  QUOTE_TTL_MINUTES,
  hasExpired,
  quoteExpiresAt,
  quotedRequestMismatch,
  type QuotedRequest,
} from './stored-quote.js';

const asked = (over: Partial<QuotedRequest> = {}): QuotedRequest => ({
  date: '2027-03-06',
  adults: 2,
  children: 1,
  infants: 0,
  singleRooms: 0,
  addons: [],
  voucher: null,
  ...over,
});

describe('TP-369 how long a quote stands', () => {
  it('TP-369 expires it half an hour after it was made', () => {
    const made = new Date('2027-02-01T10:00:00.000Z');
    expect(quoteExpiresAt(made).toISOString()).toBe('2027-02-01T10:30:00.000Z');
    expect(QUOTE_TTL_MINUTES).toBe(30);
  });

  it('TP-369 still stands a second before it runs out', () => {
    const expires = new Date('2027-02-01T10:30:00.000Z');
    expect(hasExpired(expires, new Date('2027-02-01T10:29:59.000Z'))).toBe(false);
  });

  // The boundary belongs to the stale side. Being generous here means charging a price that may
  // have changed, which is the one thing D31 §1 exists to prevent.
  it('TP-369 is gone exactly at its expiry, not valid', () => {
    const expires = new Date('2027-02-01T10:30:00.000Z');
    expect(hasExpired(expires, expires)).toBe(true);
    expect(hasExpired(expires, new Date('2027-02-01T10:30:01.000Z'))).toBe(true);
  });
});

describe('TP-369 whether a booking asks for what was quoted', () => {
  it('TP-369 accepts an identical request', () => {
    expect(quotedRequestMismatch(asked(), asked())).toBeNull();
  });

  it.each([
    ['date', { date: '2027-03-07' }],
    ['adults', { adults: 3 }],
    ['children', { children: 0 }],
    ['infants', { infants: 1 }],
    // The request's own spelling, not a snake_case translation of it: it travels as a
    // `FieldProblem.path`, and a form looks the control up by this (`D51`, `TP-454`).
    ['singleRooms', { singleRooms: 1 }],
  ] as const)('TP-369 names %s when it differs', (field, change) => {
    expect(quotedRequestMismatch(asked(), asked(change))).toBe(field);
  });

  it('TP-369 treats a date and no date as different things', () => {
    expect(quotedRequestMismatch(asked({ date: null }), asked())).toBe('date');
    expect(quotedRequestMismatch(asked(), asked({ date: null }))).toBe('date');
    expect(quotedRequestMismatch(asked({ date: null }), asked({ date: null }))).toBeNull();
  });

  describe('the extras', () => {
    it('TP-369 ignores the order they were picked in', () => {
      const quoted = asked({ addons: [{ code: 'balloon' }, { code: 'guide', qty: 2 }] });
      const booked = asked({ addons: [{ code: 'guide', qty: 2 }, { code: 'balloon' }] });
      expect(quotedRequestMismatch(quoted, booked)).toBeNull();
    });

    // `addons=balloon` and `addons=balloon:1` price identically, so refusing one against the
    // other would reject a booking over a spelling rather than over a difference.
    it('TP-369 reads a missing quantity as one', () => {
      const quoted = asked({ addons: [{ code: 'balloon' }] });
      const booked = asked({ addons: [{ code: 'balloon', qty: 1 }] });
      expect(quotedRequestMismatch(quoted, booked)).toBeNull();
    });

    it('TP-369 notices a different quantity', () => {
      const quoted = asked({ addons: [{ code: 'balloon', qty: 1 }] });
      const booked = asked({ addons: [{ code: 'balloon', qty: 2 }] });
      expect(quotedRequestMismatch(quoted, booked)).toBe('addons');
    });

    it('TP-369 notices an extra that was not quoted', () => {
      const quoted = asked({ addons: [{ code: 'balloon' }] });
      const booked = asked({ addons: [{ code: 'balloon' }, { code: 'guide' }] });
      expect(quotedRequestMismatch(quoted, booked)).toBe('addons');
    });

    it('TP-369 notices a different extra of the same count', () => {
      const quoted = asked({ addons: [{ code: 'balloon' }] });
      const booked = asked({ addons: [{ code: 'guide' }] });
      expect(quotedRequestMismatch(quoted, booked)).toBe('addons');
    });

    // The same code twice is one ask of two travellers, and `addonPicksFrom` keeps only the first
    // mention — but this function is given whatever the caller stored, so it has to be right
    // about a repeat rather than assume one cannot arrive.
    it('TP-369 adds up a code that appears twice', () => {
      const quoted = asked({ addons: [{ code: 'balloon', qty: 2 }] });
      const booked = asked({ addons: [{ code: 'balloon' }, { code: 'balloon' }] });
      expect(quotedRequestMismatch(quoted, booked)).toBe('addons');
    });
  });

  // The date is checked first and the extras last, so a request that differs in both is reported
  // as differing in the date. One field and not six: a client that disagrees about one is sending
  // the wrong body, and naming all of them is no more actionable.
  it('TP-369 names only the first field that differs', () => {
    const booked = asked({ date: '2027-03-07', adults: 9, addons: [{ code: 'balloon' }] });
    expect(quotedRequestMismatch(asked(), booked)).toBe('date');
  });
});
