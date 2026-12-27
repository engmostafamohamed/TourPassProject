import { Injectable } from '@nestjs/common';
import { cairoDay, DomainError, type Translated } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RefundTier } from '../../../catalog/index.js';
import type { BookingStatus } from '../../domain/booking.js';
import {
  cancellationProblem,
  refundOnCancellation,
  type CancellationProblem,
  type CancellationTerms,
  type RefundReason,
} from '../../domain/cancellation-policy.js';

/** What a traveller is shown before they confirm — `UC-B13`, criterion 1. */
export interface CancellationPreview {
  ref: string;
  status: BookingStatus;
  programmeTitle: Translated;
  /** Cairo day, `YYYY-MM-DD` (`D12`). */
  startDate: string;
  currency: string;
  totalMinor: number;
  paidMinor: number;
  /** What the policy gives back, as it stands now. */
  refundMinor: number;
  pctBack: number;
  reason: RefundReason;
  /** The tier that decided it, so the page can name the threshold. Null when none did. */
  tier: RefundTier | null;
  /**
   * `null` when the booking may be cancelled, and the reason when it may not.
   *
   * A refusal rather than an error, because the page has something to say either way: *"this trip
   * has already started"* beside the dates the traveller is looking at is an answer, and a 409
   * on a page they only opened to read is not.
   */
  problem: CancellationProblem | null;
  /** The free window the booking agreed to, so the page can say what the promise was. */
  freeCancellationHours: number;
}

/**
 * What cancelling this trip would do, before anything is done — `UC-B13`, criterion 1.
 *
 * *"Given a confirmed booking, when I start to cancel, then I see the refund from the policy
 * saved at booking time before I confirm."* Every figure here comes from `policySnapshot`, not
 * from the programme as it reads today: a programme whose free window was shortened last week
 * does not shorten the window on a booking taken under the old one (`D7`).
 *
 * **The customer is part of the lookup, not a check after it** (`D55`), so another customer's
 * reference has nothing to answer with — and the refusal is `404`, never `403`, which would say
 * *that reference exists and is not yours*.
 *
 * **It reads and decides nothing.** The same two functions run again inside the cancellation's
 * own transaction, on the row as it is then: this is a page, and a figure shown at 11:59 against
 * a window that closes at noon must not be the figure that is paid.
 */
@Injectable()
export class CancellationPreviewQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(customerId: string, ref: string, now: Date = new Date()): Promise<CancellationPreview> {
    const booking = await this.prisma.booking.findFirst({
      where: { ref, customerId },
      select: {
        ref: true,
        status: true,
        startDate: true,
        currency: true,
        totalMinor: true,
        paidMinor: true,
        policySnapshot: true,
        programme: { select: { title: true } },
      },
    });

    if (!booking) throw new DomainError('NOT_FOUND', 'No trip with that reference.', { ref });

    // A `date` column is stored at UTC midnight, so its own ISO day *is* the calendar day it
    // holds — the convention every other query here follows. `cairoDay` is for an instant, and
    // `now` below is one.
    const startDate = booking.startDate.toISOString().slice(0, 10);
    const terms = cancellationTermsOf(booking.policySnapshot);
    const cancellable = {
      status: booking.status as BookingStatus,
      startDate,
      totalMinor: booking.totalMinor,
      paidMinor: booking.paidMinor,
    };

    const problem = cancellationProblem(cancellable, cairoDay(now));
    const refund = refundOnCancellation(cancellable, terms, now);

    return {
      ref: booking.ref,
      status: cancellable.status,
      programmeTitle: booking.programme.title as Translated,
      startDate,
      currency: booking.currency,
      totalMinor: booking.totalMinor,
      paidMinor: booking.paidMinor,
      refundMinor: problem === null ? refund.refundMinor : 0,
      pctBack: problem === null ? refund.pctBack : 0,
      reason: refund.reason,
      tier: refund.tier,
      problem,
      freeCancellationHours: terms.freeCancellationHours,
    };
  }
}

/**
 * Reads the cancellation half of a booking's `policySnapshot`.
 *
 * **Defensive on purpose.** The column is `jsonb`, so nothing type-checks what is in it, and the
 * seed writes `{ source: 'prototype', seeded: true }` for all 73 of its bookings — no terms at
 * all. A booking taken before `TP-52` has no `refundTiers` either. Both read as *no free window
 * and no tiers*, which is the honest answer: nothing was agreed, so nothing is promised, and the
 * traveller is told the policy gave nothing back rather than being handed a figure invented here.
 */
export function cancellationTermsOf(snapshot: unknown): CancellationTerms {
  const policy = (snapshot ?? {}) as { freeCancellationHours?: unknown; refundTiers?: unknown };

  const freeCancellationHours =
    typeof policy.freeCancellationHours === 'number' && policy.freeCancellationHours >= 0
      ? policy.freeCancellationHours
      : 0;

  const refundTiers = Array.isArray(policy.refundTiers)
    ? policy.refundTiers.filter(
        (tier): tier is RefundTier =>
          typeof tier === 'object' &&
          tier !== null &&
          typeof (tier as RefundTier).days === 'number' &&
          typeof (tier as RefundTier).pct === 'number',
      )
    : [];

  return { freeCancellationHours, refundTiers };
}
