/**
 * What a traveller gets back when they cancel, and whether they may cancel at all — `UC-B13`.
 *
 * **The rule is the one the website publishes**, which is not the one the prototype's client app
 * runs on. `design/tour-strings.js` promises *"Free cancellation up to 24 hours before departure"*
 * in the site banner, in the policy block, in the FAQ (*"the deposit is returned in full"*) and
 * again in the booking checkbox a visitor ticks — while `design/tourpass-app.html` gates its
 * cancel button on `hrsAgo < 24`, which is 24 hours from **booking**, and then refunds
 * `min(netPrice * pax, paidUsd)` without reading the policy at all. The published promise is what
 * the customer agreed to, and it is already what `policySnapshot.freeCancellationHours` stores
 * (`TP-41`); the app's version is a demo shortcut and is not ported.
 *
 * **Both halves of the published policy are here** (`D59`). The free window is a cliff — inside
 * it everything comes back — and outside it the `{ days, pct }` tiers decide, which is the
 * `refundStep` string the site already carries (*"{d}+ days before: {p}% back"*) and the rule the
 * admin's own policy editor writes. No seeded programme configures a tier, so today every
 * programme is 100% or nothing; the tiers are read from the snapshot so that the day one is set,
 * the bookings taken under it honour it.
 *
 * **The two are alternatives, not layers**, which is only obvious once the arithmetic is done: a
 * free window of 24 hours makes every cancellation more than a day out free, so a tier at 30, 14
 * or 7 days can never fire and the site's `refundStep` string is dead copy. A programme that
 * wants tiered refunds therefore sets a small window — or nought, which means no free window at
 * all — and the tiers take over. Every programme the prototype ships is the other arrangement:
 * a generous window and no tiers.
 */
import { cairoDay, cairoDaysBetween, cairoDayStart } from '@tourpass/shared';

import type { RefundTier } from '../../catalog/index.js';
import type { BookingStatus } from './booking.js';

/** The cancellation half of `policySnapshot`, as it was agreed (`D7`). */
export interface CancellationTerms {
  /** Cancel free up to this many hours before departure. */
  freeCancellationHours: number;
  /** Empty on every programme the prototype ships. */
  refundTiers: readonly RefundTier[];
}

/**
 * Why the refund came to what it did — shown to the traveller and written onto the booking.
 *
 * Published as one list because three things read it: the contract's enum, the generated client,
 * and the page that turns each into a sentence. `TP-46` learnt that with `VOUCHER_REFUSALS`.
 */
export const REFUND_REASONS = ['free_window', 'tier', 'nothing_paid', 'window_closed'] as const;

export type RefundReason = (typeof REFUND_REASONS)[number];

export interface RefundDecision {
  /** Percentage of the trip price the policy gives back, 0-100. */
  pctBack: number;
  /** What that comes to, capped at what has actually been paid. Minor units. */
  refundMinor: number;
  reason: RefundReason;
  /** The tier that decided it, when one did - so a page can name the threshold. */
  tier: RefundTier | null;
}

/** As much of a booking as the refund decision needs. `startDate` is a Cairo day (`D12`). */
export interface CancellableBooking {
  status: BookingStatus;
  startDate: string;
  totalMinor: number;
  paidMinor: number;
}

/** Statuses a traveller may cancel out of. `completed` is a trip already taken. */
export const CANCELLABLE_STATUSES = ['held', 'pending_payment', 'confirmed'] as const;

/** Why a cancellation is refused, or `null` when it is allowed. */
export type CancellationProblem = 'already_cancelled' | 'trip_started' | 'not_cancellable';

/**
 * Whether this booking may be cancelled at all — `UC-B13`'s fourth criterion.
 *
 * *"Given the trip has started, then self-service cancellation is not offered."* The state
 * machine already refuses `completed` and `cancelled`, so the date is the part only this can
 * answer: a booking is still `confirmed` on the morning it departs, because nothing marks a trip
 * complete yet. The comparison is `>=` rather than `>`, because a trip that leaves this morning
 * has started — what is owed or owing on it from then on is a conversation with staff, not a
 * button.
 */
export function cancellationProblem(
  booking: { status: BookingStatus; startDate: string },
  today: string,
): CancellationProblem | null {
  if (booking.status === 'cancelled') return 'already_cancelled';
  if (booking.status === 'completed') return 'trip_started';
  if (today >= booking.startDate) return 'trip_started';
  if (!(CANCELLABLE_STATUSES as readonly string[]).includes(booking.status)) {
    return 'not_cancellable';
  }

  return null;
}

/**
 * What the policy gives back if this booking is cancelled now.
 *
 * **Every answer is a percentage of the trip price, capped at what was paid** — one formula, and
 * the cap is what makes it coherent. A tier of 50% on a booking that has only paid a 20% deposit
 * cannot hand back more than the deposit, and the prototype caps its own refund the same way
 * (`Math.min(netPrice * pax, paidUsd)`). The free window is simply `pctBack: 100`.
 *
 * **Hours for the window, calendar days for the tiers**, which is how each is written. The window
 * counts to the moment the trip's day begins in Egypt (`cairoDayStart`) — reading the date as UTC
 * midnight would quietly add two or three hours to it — while a tier is a count of whole days and
 * has no time of day in it at all, the same arithmetic `balance.ts` uses.
 */
export function refundOnCancellation(
  booking: CancellableBooking,
  terms: CancellationTerms,
  now: Date,
): RefundDecision {
  // Nothing has been paid, so there is nothing to give back whatever the policy says. Answered
  // first because it is the commonest cancellation of all — a hold somebody thought better of —
  // and because "0% back" would read as a refusal rather than as the plain fact it is.
  if (booking.paidMinor <= 0) {
    return { pctBack: 0, refundMinor: 0, reason: 'nothing_paid', tier: null };
  }

  const hoursLeft = (cairoDayStart(booking.startDate).getTime() - now.getTime()) / 3_600_000;

  // **Nought hours means no free window, not "free right up to departure".** The literal reading
  // would make every cancellation free, since a trip that has not started always has hours left,
  // and it would put the tiers permanently out of reach — which is the one configuration they
  // exist for. `booking-terms.ts` has read a nought the same way since `TP-34`: *"coercing would
  // read an unset policy as 'no free cancellation at all'"*.
  if (terms.freeCancellationHours > 0 && hoursLeft >= terms.freeCancellationHours) {
    return decision(100, booking, 'free_window', null);
  }

  const daysLeft = cairoDaysBetween(cairoDay(now), booking.startDate);
  const tier = highestTierMet(terms.refundTiers, daysLeft);

  if (tier !== null) return decision(tier.pct, booking, 'tier', tier);

  return { pctBack: 0, refundMinor: 0, reason: 'window_closed', tier: null };
}

/**
 * The tier that applies, or `null` when none does.
 *
 * The highest threshold still met is found by comparing, not by taking the first of a sorted
 * list: the snapshot is `jsonb`, and a tier list written by hand, by a migration or by an older
 * admin may arrive in any order. Reading "the first one that fits" out of an unsorted list would
 * hand a traveller whichever tier happened to be typed first.
 */
function highestTierMet(tiers: readonly RefundTier[], daysLeft: number): RefundTier | null {
  const met = tiers.filter((tier) => daysLeft >= tier.days);
  if (met.length === 0) return null;

  return met.reduce((best, tier) => (tier.days > best.days ? tier : best));
}

function decision(
  pctBack: number,
  booking: CancellableBooking,
  reason: RefundReason,
  tier: RefundTier | null,
): RefundDecision {
  // Rounded to minor units, the way the prototype rounds its own refund, and never more than was
  // actually handed over.
  const share = Math.round((booking.totalMinor * pctBack) / 100);

  return { pctBack, refundMinor: Math.min(share, booking.paidMinor), reason, tier };
}
