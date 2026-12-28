import { Injectable } from '@nestjs/common';
import { DomainError, translatedOf, type Translated } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { hashOfferToken } from '../commands/offer-waitlist-seats.command.js';

/** What the offer in an email's link turns out to be. */
export interface WaitlistOffer {
  programmeSlug: string;
  programmeTitle: Translated;
  /** The departure, as `YYYY-MM-DD`. */
  date: string;
  /** How many seats are being held, which is the party that joined the list. */
  seats: number;
  /** When the hold lapses, as an ISO instant. */
  expiresAt: string;
}

/**
 * Reads the offer a booking link carries, so the page can open on the right date (`UC-J03`).
 *
 * ## Why the page needs this at all
 *
 * The seats are held, which means `GET /programmes/:slug/departures` reports that date as
 * **full** — correctly, because they are not available to anybody who has not been offered them.
 * So a page that read the date picker and nothing else would show the party holding the offer
 * that their own date has no room. This is the one call that says otherwise, and it answers only
 * for somebody holding the token.
 *
 * ## It answers two refusals and they mean different things
 *
 * A token nobody ever had is a `404`, the same as one that has already been spent — a stranger
 * guessing and an honest link that has been used get the same answer, so neither reveals the
 * other (`D55`). An offer whose day has passed is `OFFER_EXPIRED`, which is a different fact and
 * worth telling: those seats really were theirs, and the page can say so and offer the waitlist
 * again rather than implying the email was never real.
 */
@Injectable()
export class FindWaitlistOfferQuery {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @throws `NOT_FOUND` when the token names no open offer.
   * @throws `OFFER_EXPIRED` when it names one whose day has passed.
   */
  async run(token: string, now: Date): Promise<WaitlistOffer> {
    const entry = await this.prisma.waitlistEntry.findUnique({
      where: { offerTokenHash: hashOfferToken(token) },
      select: {
        pax: true,
        status: true,
        offerExpiresAt: true,
        departure: {
          select: { startDate: true, programme: { select: { slug: true, title: true } } },
        },
      },
    });

    if (!entry || entry.status !== 'offered' || entry.offerExpiresAt === null) {
      throw new DomainError('NOT_FOUND', 'That offer is no longer open.', {});
    }

    if (entry.offerExpiresAt <= now) {
      throw new DomainError('OFFER_EXPIRED', 'That offer has expired.', {});
    }

    return {
      programmeSlug: entry.departure.programme.slug,
      programmeTitle: translatedOf(entry.departure.programme.title),
      date: entry.departure.startDate.toISOString().slice(0, 10),
      seats: entry.pax,
      expiresAt: entry.offerExpiresAt.toISOString(),
    };
  }
}
