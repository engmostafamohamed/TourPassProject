import { Module } from '@nestjs/common';

import { ActiveDealQuery } from './application/queries/active-deal.query.js';

/**
 * Promotions: the `deals` table, and the `vouchers` tables when `TP-46` arrives.
 *
 * It imports nothing. A deal belongs to a programme, but it is pricing that asks what the deal
 * takes off, so pricing calls in here — the same direction the catalogue and reviews take, and
 * the only one that does not make a cycle.
 */
@Module({
  providers: [ActiveDealQuery],
  exports: [ActiveDealQuery],
})
export class PromotionsModule {}
