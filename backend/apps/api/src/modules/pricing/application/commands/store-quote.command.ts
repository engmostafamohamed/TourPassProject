import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { visibleToVisitorsWhere } from '../../../catalog/index.js';
import { quoteExpiresAt, type QuotedRequest } from '../../domain/stored-quote.js';
import { GetQuoteQuery, type ProgrammeQuote } from '../queries/get-quote.query.js';

/** A quote, written down, with the id a booking carries and the moment it stops standing. */
export interface StoredQuoteResult {
  id: string;
  expiresAt: string;
  quote: ProgrammeQuote;
}

/**
 * Prices a trip and writes the answer down (`D31 §1`, `TP-369`).
 *
 * The same arithmetic `GET /programmes/:slug/quote` answers with — this adds the row, nothing
 * else. Pricing a page is a read and stays a read; **this** is the one a visitor commits to, taken
 * at the last step of the form, so the booking that follows has something to be compared against.
 *
 * It is a write and not a read, which is why it is a `POST` and a command: asking for a price
 * leaves nothing behind, and agreeing to one leaves a row.
 */
@Injectable()
export class StoreQuoteCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly getQuote: GetQuoteQuery,
  ) {}

  /**
   * **No `currency` parameter, and that is the point of this one.**
   *
   * `GET /programmes/:slug/quote` prices a page and takes `?currency=`, because a visitor reads
   * prices in their own money. This writes down what is *agreed*, and what is agreed is dollars
   * (`D26`): the row is what `AgreedQuoteQuery` prices against when the booking arrives, so a
   * quote stored in pounds and re-priced in dollars would be refused as `QUOTE_CHANGED` every
   * single time. `stored_quotes.currency` exists for the day a second currency is genuinely
   * charged in (`D45`), and this is the line to change then.
   */
  async run(slug: string, request: QuotedRequest, now: Date = new Date()): Promise<StoredQuoteResult> {
    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: { id: true },
    });

    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug });

    const quote = await this.getQuote.run(slug, request, now);
    const expiresAt = quoteExpiresAt(now);

    const stored = await this.prisma.storedQuote.create({
      data: {
        programmeId: programme.id,
        startDate: request.date ? new Date(`${request.date}T00:00:00.000Z`) : null,
        // Stored as asked, not as priced. `quote.children` is the *charged* count, which is zero
        // on a programme with no child rule (`D43`), so saving the quote's figures would make a
        // family of four look like a quote for two and the booking would never match it.
        request: request as unknown as object,
        quote: quote as unknown as object,
        totalMinor: quote.totalMinor,
        currency: quote.currency,
        expiresAt,
      },
      select: { id: true },
    });

    return { id: stored.id, expiresAt: expiresAt.toISOString(), quote };
  }
}
