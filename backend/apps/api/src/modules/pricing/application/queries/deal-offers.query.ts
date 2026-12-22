import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { visibleToVisitorsWhere } from '../../../catalog/index.js';
import { liveDeal, type LiveDeal } from '../../../promotions/index.js';
import { convertMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
import { discounted } from '../../domain/rules/deal.js';

export interface DealOffer extends LiveDeal {
  programmeSlug: string;
  programmeTitle: { en: string; ar: string };
  /** The price before the deal, in minor units, with its currency beside it. */
  wasMinor: number;
  /** And after it. The browser never multiplies by a percentage (D7). */
  nowMinor: number;
  currency: string;
}

/**
 * Every deal a visitor may be shown, priced, newest first.
 *
 * The ticker above the menu and the home page's deals section both need this, and both need an
 * amount beside the percentage: "−18%" alone tells nobody what they would pay.
 *
 * **It lives in pricing and not in promotions**, although it is a list of deals. Promotions
 * owns whether a deal is running; what it costs is pricing's, and `discounted` is already
 * written there and tested against the golden file. Computing it in promotions would be a
 * second copy of the rounding — and promotions importing pricing would close a cycle, since
 * pricing already imports promotions.
 *
 * The visibility rule comes from the catalogue for the same reason: a deal advertising a draft
 * programme would link to a page that 404s, and that question has one answer already.
 */
@Injectable()
export class DealOffersQuery {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * `currency` is what both prices come back in.
   *
   * The deal is taken off in dollars and each side converted afterwards, not the other way
   * round: a percentage applied to an already-rounded pound figure drifts from the dollars we
   * actually charge.
   */
  async run(now: Date = new Date(), currency: Currency = US_DOLLAR): Promise<DealOffer[]> {
    const rows = await this.prisma.deal.findMany({
      where: { active: true, programme: visibleToVisitorsWhere(now) },
      select: {
        offPct: true,
        endsAt: true,
        rolling: true,
        seatLimit: true,
        seatsSold: true,
        active: true,
        programme: { select: { slug: true, title: true, basePriceMinor: true, currency: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const offers: DealOffer[] = [];

    for (const row of rows) {
      // `off_pct` is a Decimal, because a 7.5% deal is a real thing, and the driver adapter
      // hands it over as a string.
      const live = liveDeal({ ...row, offPct: Number(row.offPct) }, now);
      // Finished, switched off, or sold out at the discount: all three mean the next person to
      // book pays the standard price, so none of them belongs on a ticker.
      if (live.offPct <= 0) continue;

      const wasMinor = Number(row.programme.basePriceMinor);

      offers.push({
        ...live,
        programmeSlug: row.programme.slug,
        programmeTitle: row.programme.title as { en: string; ar: string },
        wasMinor: convertMinor(wasMinor, currency),
        nowMinor: convertMinor(discounted(wasMinor, live.offPct), currency),
        currency: currency.code,
      });
    }

    return offers;
  }
}
