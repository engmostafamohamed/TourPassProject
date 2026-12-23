import { describe, expect, it } from 'vitest';

import { BalanceReminderKind as PrismaKind } from '../../../generated/prisma/enums.js';
import {
  balanceReminderDue,
  MIN_REMINDABLE_MINOR,
  outstandingMinor,
  type RemindableBooking,
} from './balance-reminder.js';

/** A confirmed booking with a deposit paid, due to travel on 30 December. */
const booking = (over: Partial<RemindableBooking> = {}): RemindableBooking => ({
  status: 'confirmed',
  startDate: '2026-12-30',
  balanceDueOn: '2026-12-16',
  totalMinor: 138_000,
  paidMinor: 27_600,
  ...over,
});

describe('TP-53: which balance reminder is owed today', () => {
  it('sends nothing while the due date is further off than the programme reminds', () => {
    expect(balanceReminderDue(booking(), 3, '2026-12-12')).toBeNull();
  });

  it('sends `soon` from the reminder window opening', () => {
    // 3 days before 16 December.
    expect(balanceReminderDue(booking(), 3, '2026-12-13')).toBe('soon');
    expect(balanceReminderDue(booking(), 3, '2026-12-15')).toBe('soon');
  });

  it('sends `due` on the day itself and every day after it', () => {
    expect(balanceReminderDue(booking(), 3, '2026-12-16')).toBe('due');

    // Already late. One `due` reminder is still owed rather than none: a balance that slipped is
    // exactly the one worth asking about, and the unique key is what keeps it to one.
    expect(balanceReminderDue(booking(), 3, '2026-12-20')).toBe('due');
  });

  it('stops once the trip has started, because then it is a conversation', () => {
    expect(balanceReminderDue(booking(), 3, '2026-12-31')).toBeNull();
  });

  it('still reminds on the day of travel, when the money can still arrive', () => {
    expect(balanceReminderDue(booking(), 3, '2026-12-30')).toBe('due');
  });

  it('reminds nobody whose booking is not confirmed', () => {
    // A `held` or `pending_payment` booking owes a deposit, not a balance, and `UC-J01` is what
    // deals with it. Telling them the rest is due is the one reminder that loses a booking.
    for (const status of ['held', 'pending_payment', 'cancelled', 'completed'] as const) {
      expect(balanceReminderDue(booking({ status }), 3, '2026-12-16')).toBeNull();
    }
  });

  it('reminds nobody who owes nothing, or less than one unit of the currency', () => {
    expect(balanceReminderDue(booking({ paidMinor: 138_000 }), 3, '2026-12-16')).toBeNull();
    expect(
      balanceReminderDue(booking({ paidMinor: 138_000 - (MIN_REMINDABLE_MINOR - 1) }), 3, '2026-12-16'),
    ).toBeNull();
    expect(balanceReminderDue(booking({ paidMinor: 138_000 - MIN_REMINDABLE_MINOR }), 3, '2026-12-16')).toBe(
      'due',
    );
  });

  it('reminds nobody whose booking has no balance date', () => {
    expect(balanceReminderDue(booking({ balanceDueOn: null }), 3, '2026-12-16')).toBeNull();
  });

  it('counts the window in calendar days, across a month and a year', () => {
    const newYear = booking({ balanceDueOn: '2027-01-02', startDate: '2027-01-16' });

    expect(balanceReminderDue(newYear, 7, '2026-12-25')).toBeNull();
    expect(balanceReminderDue(newYear, 7, '2026-12-26')).toBe('soon');
  });

  it('reports what is still owed, never a negative', () => {
    expect(outstandingMinor(booking())).toBe(110_400);
    expect(outstandingMinor(booking({ paidMinor: 200_000 }))).toBe(0);
  });

  it('names the same two kinds the database does', () => {
    // The guard every domain list in this repository carries (`booking.spec.ts`,
    // `payment.spec.ts`): a hand-written copy of a database enum is `TP-33` waiting to happen.
    const kinds: ReadonlyArray<ReturnType<typeof balanceReminderDue>> = ['soon', 'due'];

    expect(kinds).toEqual(Object.values(PrismaKind));
  });
});
