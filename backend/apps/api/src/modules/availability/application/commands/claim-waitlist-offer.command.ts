import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { hashOfferToken } from './offer-waitlist-seats.command.js';

/**
 * Takes the seats a waitlist offer was holding, so the booking can have them (`UC-J03`).
 *
 * ## Why this exists at all
 *
 * A live offer counts against `seatsLeft`, so without this the party holding one would be
 * refused by their own hold: they would click the link in the email, reach the last step, and be
 * told the date is full by the seats being kept for them. Marking the entry `booked` is what
 * takes it out of that count, and it must happen **in the booking's own transaction, before
 * `TakeSeatsCommand` reads the figure** — which is why this takes the transaction rather than
 * opening one. `CreateBookingCommand` is what wraps both.
 *
 * ## It is allowed to fail quietly in exactly one way
 *
 * A token that names no live offer throws, because the caller asked to claim something. But a
 * booking that simply carries no token at all never gets here: a visitor who was never offered
 * anything is an ordinary visitor, and the offer is the exception rather than the rule.
 */
@Injectable()
export class ClaimWaitlistOfferCommand {
  /**
   * Claims the offer this token names, and answers how many seats it was holding.
   *
   * @throws `NOT_FOUND` when the token names no offer at all — a mistyped link, or one from an
   *   offer that has since been claimed. Never `403`: a stranger's token and a token nobody ever
   *   had are the same answer, so neither tells anybody that the other exists (`D55`).
   * @throws `OFFER_EXPIRED` when the day has passed. A different answer on purpose — the seats
   *   really were theirs and are not any more, and the page can say so and offer the waitlist
   *   again rather than pretending the link was never real.
   * @throws `VALIDATION_FAILED` when the token is for another departure than the one being
   *   booked, which means the link was carried onto a different date.
   */
  async run(
    tx: PrismaTransaction,
    input: { token: string; departureId: string },
    now: Date,
  ): Promise<number> {
    const entry = await tx.waitlistEntry.findUnique({
      where: { offerTokenHash: hashOfferToken(input.token) },
      select: { id: true, departureId: true, pax: true, status: true, offerExpiresAt: true },
    });

    if (!entry || entry.status !== 'offered') {
      throw new DomainError('NOT_FOUND', 'That offer is no longer open.', {});
    }

    if (entry.departureId !== input.departureId) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That offer is for another date.',
        fieldProblem('offerToken', 'wrong_departure', 'That offer is for another date.'),
      );
    }

    if (entry.offerExpiresAt !== null && entry.offerExpiresAt <= now) {
      throw new DomainError('OFFER_EXPIRED', 'That offer has expired.', {});
    }

    await tx.waitlistEntry.update({
      where: { id: entry.id },
      // `booked` and the token cleared: the seats have been taken, so the link has done its one
      // job and must not do it twice. `alreadyWaiting` counts `booked` as still on the list, on
      // purpose — they asked for this date and they got it, and reviving the row would erase the
      // record that the offer worked (`TP-47`).
      data: { status: 'booked', offerTokenHash: null },
    });

    return entry.pax;
  }
}
