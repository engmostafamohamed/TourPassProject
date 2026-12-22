import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { hasExpired, quotedRequestMismatch, type QuotedRequest } from '../../domain/stored-quote.js';
import { StoreQuoteCommand } from '../commands/store-quote.command.js';
import { GetQuoteQuery, type ProgrammeQuote } from './get-quote.query.js';

/** The price a booking may be written at, and the fresh quote it was checked against. */
export interface AgreedQuote {
  /** The quote as it stands now. Equal in total to what the visitor was shown, or this throws. */
  quote: ProgrammeQuote;
  /** The id of the quote that was honoured, for the booking row to record. */
  quoteId: string;
}

/**
 * Honours a stored quote, or refuses to (`D31 §1`, `TP-369`).
 *
 * Four things have to be true before a booking may be charged: the quote exists, it has not run
 * out, it is a price for what is actually being booked, and that price has not moved. They are
 * checked in that order, because each is only a sensible question once the one before it is
 * answered — and each gets its own refusal, because they are four different things to tell a
 * visitor and one of them is not their fault at all.
 *
 * | | |
 * |---|---|
 * | the id is unknown | `NOT_FOUND` — a client fault; nothing was ever agreed |
 * | it has run out | `QUOTE_EXPIRED`, with a fresh quote to book against |
 * | it prices something else | `VALIDATION_FAILED` with `details.quote` naming the field |
 * | the price has moved | `QUOTE_CHANGED`, with both totals and a fresh quote |
 *
 * **The last two refusals carry a new quote id**, because `D31 §1` says the difference is returned
 * *to accept*. Accepting is booking again against the new quote, and nothing else — there is
 * deliberately no "charge me whatever it is now" flag, which would be the silent charge the whole
 * ruling exists to prevent, with one more round trip.
 */
@Injectable()
export class AgreedQuoteQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly getQuote: GetQuoteQuery,
    private readonly storeQuote: StoreQuoteCommand,
  ) {}

  async run(
    quoteId: string,
    slug: string,
    asked: QuotedRequest,
    now: Date = new Date(),
  ): Promise<AgreedQuote> {
    const stored = await this.prisma.storedQuote.findUnique({
      where: { id: quoteId },
      select: {
        id: true,
        request: true,
        totalMinor: true,
        currency: true,
        expiresAt: true,
        programme: { select: { slug: true } },
      },
    });

    // An id that belongs to another programme is the same thing as an id that does not exist: it
    // is not a quote for this trip, and saying which trip it *is* for would answer a question
    // nobody asking honestly needs answered.
    if (!stored || stored.programme.slug !== slug) {
      throw new DomainError('NOT_FOUND', 'No such quote.', { quoteId });
    }

    if (hasExpired(stored.expiresAt, now)) {
      const fresh = await this.storeQuote.run(slug, asked, now);
      throw new DomainError('QUOTE_EXPIRED', 'That price is out of date.', {
        quoteId: fresh.id,
        expiresAt: fresh.expiresAt,
        totalMinor: fresh.quote.totalMinor,
        currency: fresh.quote.currency,
      });
    }

    const mismatch = quotedRequestMismatch(stored.request as unknown as QuotedRequest, asked);
    if (mismatch) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That quote is not a price for this booking.',
        // The path is the field itself, so a form marks the control the visitor changed rather
        // than the quote id they have never seen (`D51`).
        fieldProblem(mismatch, 'does_not_match_quote', `${mismatch} is not what this quote was priced for.`),
      );
    }

    const quote = await this.getQuote.run(slug, asked, now);

    if (quote.totalMinor !== stored.totalMinor || quote.currency !== stored.currency) {
      const fresh = await this.storeQuote.run(slug, asked, now);
      throw new DomainError('QUOTE_CHANGED', 'The price has changed since you were quoted.', {
        quoteId: fresh.id,
        expiresAt: fresh.expiresAt,
        quotedTotalMinor: stored.totalMinor,
        totalMinor: quote.totalMinor,
        differenceMinor: quote.totalMinor - stored.totalMinor,
        currency: quote.currency,
      });
    }

    return { quote, quoteId: stored.id };
  }
}
