import { describe, expect, it } from 'vitest';

import { BOOKING_STATUSES } from './booking.js';
import {
  CANCELLABLE_STATUSES,
  cancellationProblem,
  REFUND_REASONS,
  refundOnCancellation,
  type CancellableBooking,
  type CancellationTerms,
} from './cancellation-policy.js';

/** A trip on 2 January 2027, paid in full. Winter, so Cairo is +02:00. */
const booking: CancellableBooking = {
  status: 'confirmed',
  startDate: '2027-01-02',
  totalMinor: 138_000,
  paidMinor: 138_000,
};

const noTiers: CancellationTerms = { freeCancellationHours: 24, refundTiers: [] };

/**
 * A tiered programme, and the window is nought on purpose.
 *
 * The two published rules are alternatives rather than layers: with a 24-hour window every
 * cancellation more than a day out is already free, so a tier at 30, 14 or 7 days can never fire.
 * A programme that wants tiers turns the window off.
 */
const tiered: CancellationTerms = {
  freeCancellationHours: 0,
  refundTiers: [
    { days: 30, pct: 100 },
    { days: 14, pct: 50 },
    { days: 7, pct: 25 },
  ],
};

describe('cancellationProblem', () => {
  it('allows a confirmed booking whose trip is still ahead', () => {
    expect(cancellationProblem(booking, '2026-12-26')).toBeNull();
  });

  it('allows a hold and a booking that is mid-checkout', () => {
    expect(cancellationProblem({ ...booking, status: 'held' }, '2026-12-26')).toBeNull();
    expect(cancellationProblem({ ...booking, status: 'pending_payment' }, '2026-12-26')).toBeNull();
  });

  it('refuses a booking that is already cancelled', () => {
    expect(cancellationProblem({ ...booking, status: 'cancelled' }, '2026-12-26')).toBe('already_cancelled');
  });

  it('refuses a trip that has been taken', () => {
    expect(cancellationProblem({ ...booking, status: 'completed' }, '2026-12-26')).toBe('trip_started');
  });

  it('refuses a trip that leaves today, not only one that has gone', () => {
    // `UC-B13`'s fourth criterion. A booking is still `confirmed` on the morning it departs,
    // because nothing marks a trip complete yet, so the date is the only thing that can say so.
    expect(cancellationProblem(booking, '2027-01-02')).toBe('trip_started');
    expect(cancellationProblem(booking, '2027-01-03')).toBe('trip_started');
    expect(cancellationProblem(booking, '2027-01-01')).toBeNull();
  });

  it('accounts for every status the database has', () => {
    // The guard `booking.spec.ts` and `pricing-rules` already carry: the statuses a traveller may
    // cancel out of, plus the ones that are refused, must be the whole enum — so a status added
    // to `booking.prisma` fails a test instead of silently falling through to `not_cancellable`.
    const refused = BOOKING_STATUSES.filter(
      (status) => !(CANCELLABLE_STATUSES as readonly string[]).includes(status),
    );

    expect([...CANCELLABLE_STATUSES, ...refused].sort()).toEqual([...BOOKING_STATUSES].sort());
    expect(refused.sort()).toEqual(['cancelled', 'completed']);
  });
});

describe('refundOnCancellation', () => {
  it('gives everything back inside the free window', () => {
    // 36 hours before the trip's day begins in Cairo, so inside a 24-hour window.
    const decision = refundOnCancellation(booking, noTiers, new Date('2026-12-31T10:00:00.000Z'));

    expect(decision).toEqual({ pctBack: 100, refundMinor: 138_000, reason: 'free_window', tier: null });
  });

  it('counts the window to the start of the trip day in Egypt, not to UTC midnight', () => {
    // The trip's day begins at 2027-01-01T22:00:00Z. A 24-hour window therefore closes at
    // 2026-12-31T22:00:00Z. Reading the date as UTC midnight would move that to 2027-01-01T00:00Z
    // and hand the traveller two extra hours.
    expect(refundOnCancellation(booking, noTiers, new Date('2026-12-31T21:59:00.000Z')).reason).toBe(
      'free_window',
    );
    expect(refundOnCancellation(booking, noTiers, new Date('2026-12-31T22:01:00.000Z')).reason).toBe(
      'window_closed',
    );
  });

  it('gives nothing back once the window has closed and no tier applies', () => {
    const decision = refundOnCancellation(booking, noTiers, new Date('2027-01-01T12:00:00.000Z'));

    expect(decision).toEqual({ pctBack: 0, refundMinor: 0, reason: 'window_closed', tier: null });
  });

  it('reads nothing paid as a fact, not as a refusal', () => {
    // The commonest cancellation of all: a hold somebody thought better of. `window_closed` would
    // read as "you were too late" to somebody who was never owed anything.
    const decision = refundOnCancellation(
      { ...booking, status: 'held', paidMinor: 0 },
      noTiers,
      new Date('2027-01-01T12:00:00.000Z'),
    );

    expect(decision).toEqual({ pctBack: 0, refundMinor: 0, reason: 'nothing_paid', tier: null });
  });

  it('takes the highest tier the remaining days still meet', () => {
    // 22 days out: past the 30-day step, so the 14-day one applies — the site's own wording,
    // "{d}+ days before: {p}% back".
    const decision = refundOnCancellation(booking, tiered, new Date('2026-12-11T12:00:00.000Z'));

    expect(decision).toEqual({
      pctBack: 50,
      refundMinor: 69_000,
      reason: 'tier',
      tier: { days: 14, pct: 50 },
    });
  });

  it('finds the highest tier however the snapshot happens to be ordered', () => {
    // The snapshot is jsonb and may have been written by hand or by an older admin. Reading the
    // first entry that fits out of an unsorted list would hand over 25% where 50% is owed.
    const shuffled: CancellationTerms = {
      freeCancellationHours: 0,
      refundTiers: [
        { days: 7, pct: 25 },
        { days: 30, pct: 100 },
        { days: 14, pct: 50 },
      ],
    };

    expect(refundOnCancellation(booking, shuffled, new Date('2026-12-11T12:00:00.000Z')).tier).toEqual({
      days: 14,
      pct: 50,
    });
  });

  it('falls through every tier once the trip is too close', () => {
    // Six days out: past 7, and the free window has gone too.
    expect(refundOnCancellation(booking, tiered, new Date('2026-12-27T12:00:00.000Z')).reason).toBe(
      'window_closed',
    );
  });

  it('never hands back more than was actually paid', () => {
    // A 50% tier on a booking that has paid only its 20% deposit. The percentage is of the trip
    // price, so half of $1,380 is $690 — and $276 is all there is to give back.
    const decision = refundOnCancellation(
      { ...booking, paidMinor: 27_600 },
      tiered,
      new Date('2026-12-11T12:00:00.000Z'),
    );

    expect(decision.pctBack).toBe(50);
    expect(decision.refundMinor).toBe(27_600);
  });

  it('rounds a part-dollar share to minor units, the way the prototype rounds its own refund', () => {
    const odd: CancellationTerms = { freeCancellationHours: 0, refundTiers: [{ days: 7, pct: 33 }] };
    const decision = refundOnCancellation(
      { ...booking, totalMinor: 137_501 },
      odd,
      new Date('2026-12-11T12:00:00.000Z'),
    );

    // 33% of 137,501 is 45,375.33
    expect(decision.refundMinor).toBe(45_375);
  });

  it('treats a window of nought hours as no free cancellation at all', () => {
    // Not as "free right up to departure", which is what the sentence literally says: a trip that
    // has not started always has hours left, so that reading would make every cancellation free
    // and put the tiers permanently out of reach.
    const none: CancellationTerms = { freeCancellationHours: 0, refundTiers: [] };

    expect(refundOnCancellation(booking, none, new Date('2026-12-26T12:00:00.000Z')).reason).toBe(
      'window_closed',
    );
  });

  it('puts the tiers out of reach whenever the free window is a whole day or more', () => {
    // The property behind every fixture above, pinned because it is the one thing about this
    // policy that is invisible until the arithmetic is done. The site publishes both rules, and
    // with the 24 hours it ships the second of them can never apply.
    const both: CancellationTerms = {
      freeCancellationHours: 24,
      refundTiers: [
        { days: 30, pct: 100 },
        { days: 14, pct: 50 },
        { days: 7, pct: 25 },
      ],
    };

    for (const day of ['2026-12-01', '2026-12-19', '2026-12-26', '2026-12-31']) {
      const decision = refundOnCancellation(booking, both, new Date(`${day}T12:00:00.000Z`));

      expect(decision.reason).toBe('free_window');
      expect(decision.tier).toBeNull();
    }
  });

  it('publishes every reason it can answer', () => {
    expect([...REFUND_REASONS].sort()).toEqual(
      ['free_window', 'nothing_paid', 'tier', 'window_closed'].sort(),
    );
  });
});
