import { describe, expect, it } from 'vitest';

import { PaymentKind } from '../../../generated/prisma/enums.js';
import { amountFor, depositOf, outstandingOf, type BookingBalance } from './payable.js';

const booking = (over: Partial<BookingBalance> = {}): BookingBalance => ({
  totalMinor: 20_000,
  paidMinor: 0,
  depositPct: 20,
  ...over,
});

describe('depositOf', () => {
  it('TP-45 is the programme default of 20 per cent', () => {
    expect(depositOf(booking())).toBe(4_000);
  });

  it('TP-45 rounds rather than floors', () => {
    // 20% of 18,999 is 3,799.8. Flooring every deposit gives away a fraction on each booking
    // and a reconciliation mismatch on every report — and `amountsDue` rounds, so flooring here
    // would also charge a different figure from the one the quote showed.
    expect(depositOf(booking({ totalMinor: 18_999 }))).toBe(3_800);
  });

  it('TP-45 follows the programme when it asks for something other than 20', () => {
    expect(depositOf(booking({ depositPct: 50 }))).toBe(10_000);
  });
});

describe('outstandingOf', () => {
  it('TP-45 is everything when nothing has been paid', () => {
    expect(outstandingOf(booking())).toBe(20_000);
  });

  it('TP-45 is the rest once a deposit has been taken', () => {
    expect(outstandingOf(booking({ paidMinor: 4_000 }))).toBe(16_000);
  });

  it('TP-45 is never negative, however the rows got that way', () => {
    expect(outstandingOf(booking({ paidMinor: 25_000 }))).toBe(0);
  });
});

describe('amountFor', () => {
  it('TP-45 charges the deposit when the deposit is chosen', () => {
    expect(amountFor(booking(), 'deposit')).toEqual({ amountMinor: 4_000, kind: 'deposit' });
  });

  it('TP-45 charges everything when the full amount is chosen', () => {
    expect(amountFor(booking(), 'full')).toEqual({ amountMinor: 20_000, kind: 'full' });
  });

  it('TP-45 calls the rest a balance once a deposit has been paid', () => {
    // The same money, a different line on an accountant's report.
    expect(amountFor(booking({ paidMinor: 4_000 }), 'full')).toEqual({
      amountMinor: 16_000,
      kind: 'balance',
    });
  });

  it('TP-45 offers the deposit only once', () => {
    // A second deposit is not a smaller payment, it is a misunderstanding: it would leave the
    // booking permanently short of its own total.
    expect(amountFor(booking({ paidMinor: 4_000 }), 'deposit')).toEqual({
      problem: 'deposit_already_paid',
    });
  });

  it('TP-45 refuses a booking with nothing left to pay', () => {
    expect(amountFor(booking({ paidMinor: 20_000 }), 'full')).toEqual({
      problem: 'nothing_left_to_pay',
    });
    expect(amountFor(booking({ paidMinor: 20_000 }), 'deposit')).toEqual({
      problem: 'nothing_left_to_pay',
    });
  });

  it('TP-45 calls a 100 per cent deposit what it is, which is the full price', () => {
    // Otherwise the booking is paid in full and reads as awaiting its balance for ever.
    expect(amountFor(booking({ depositPct: 100 }), 'deposit')).toEqual({
      amountMinor: 20_000,
      kind: 'full',
    });
  });

  it('TP-45 only ever names a kind the database has', () => {
    // The `TP-370` guard: a domain file that invents an enum member drifts from the column.
    const kinds = [
      amountFor(booking(), 'deposit'),
      amountFor(booking(), 'full'),
      amountFor(booking({ paidMinor: 4_000 }), 'full'),
    ].flatMap((result) => ('kind' in result ? [result.kind] : []));

    expect(kinds.every((kind) => Object.values(PaymentKind).includes(kind))).toBe(true);
  });
});
