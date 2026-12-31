import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../../generated/prisma/client.js';
import { type DealEdits } from '../../domain/deal-edits.js';

/**
 * A programme's deal, saved from the pricing tab — `UC-S05` criterion 2.
 *
 * ## It takes the caller's transaction
 *
 * The deal is one group on a form that also holds the five pricing rules and the payment terms,
 * and the whole form is one save (`D65`). So this runs inside `SavePricingCommand`'s transaction:
 * a deal written while the rules were refused would be half a planner's decision, applied.
 *
 * ## It upserts the row and never replaces it
 *
 * `deals.seats_sold` counts bookings already taken at the discount, and `liveDeal` stops the
 * deal when that reaches `seat_limit`. A save that deleted the row and inserted a new one would
 * put the count back to 0 and **re-open a deal that had sold out** — so the form never writes
 * that column and an existing row is updated in place.
 *
 * Switching a deal off keeps the row, which is what makes "the deal we ran last August" something
 * a planner can read, reuse and switch back on rather than retype.
 */
@Injectable()
export class SaveDealCommand {
  async run(tx: Prisma.TransactionClient, programmeId: string, edits: DealEdits): Promise<void> {
    // Newest first, the same order `ActiveDealQuery` reads in: a programme should carry one deal,
    // and where somebody has left two the recent one is the one they meant.
    const existing = await tx.deal.findFirst({
      where: { programmeId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    const data = {
      offPct: edits.offPct,
      endsAt: edits.endsAt,
      rolling: edits.rolling,
      seatLimit: edits.seatLimit,
      active: edits.active,
    };

    if (existing) {
      await tx.deal.update({ where: { id: existing.id }, data });

      return;
    }

    // Nothing to switch off, so an empty form writes no row at all: a programme that has never
    // had a deal should not carry one that says 0 % and is off.
    if (!edits.active && edits.offPct === 0) return;

    await tx.deal.create({ data: { ...data, programmeId } });
  }
}
