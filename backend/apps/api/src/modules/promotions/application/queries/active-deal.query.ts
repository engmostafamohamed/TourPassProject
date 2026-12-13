import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { liveDeal, NO_DEAL, type LiveDeal } from '../../domain/deal.js';

/** The deal a visitor may be shown on one programme, or nothing. */
@Injectable()
export class ActiveDealQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(programmeId: string, now: Date = new Date()): Promise<LiveDeal> {
    // Newest first: a programme should carry one deal, and if somebody has left two switched on
    // the recent one is the one they meant.
    const deal = await this.prisma.deal.findFirst({
      where: { programmeId, active: true },
      orderBy: { createdAt: 'desc' },
      select: { offPct: true, endsAt: true, rolling: true, seatLimit: true, seatsSold: true, active: true },
    });

    if (!deal) return NO_DEAL;

    // `off_pct` is a Decimal: a percentage with three places, because a 7.5% deal is a real
    // thing. Prisma hands it over as a string through the driver adapter.
    return liveDeal({ ...deal, offPct: Number(deal.offPct) }, now);
  }
}
