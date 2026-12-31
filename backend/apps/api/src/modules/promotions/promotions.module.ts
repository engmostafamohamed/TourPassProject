import { Module } from '@nestjs/common';

import { SaveDealCommand } from './application/commands/save-deal.command.js';
import { RedeemVoucherCommand } from './application/commands/redeem-voucher.command.js';
import { ReleaseVoucherCommand } from './application/commands/release-voucher.command.js';
import { ActiveDealQuery } from './application/queries/active-deal.query.js';
import { ValidateVoucherQuery } from './application/queries/validate-voucher.query.js';
import { ReleaseVoucherOnCancelJob } from './jobs/release-voucher-on-cancel.job.js';

/**
 * Promotions: the `deals`, `vouchers` and `voucher_redemptions` tables.
 *
 * It imports nothing. A deal belongs to a programme, but it is pricing that asks what the deal
 * takes off, so pricing calls in here — the same direction the catalogue and reviews take, and
 * the only one that does not make a cycle. A voucher is the same: promotions says whether a code
 * may be used, pricing turns it into an amount (`TP-46`).
 *
 * `ReleaseVoucherOnCancelJob` is a provider here and runs only in the worker, which is the split
 * `JobRunner` describes: the API holds the same decorated method and subscribes to nothing.
 */
@Module({
  providers: [
    ActiveDealQuery,
    ValidateVoucherQuery,
    RedeemVoucherCommand,
    ReleaseVoucherCommand,
    ReleaseVoucherOnCancelJob,
    SaveDealCommand,
  ],
  exports: [ActiveDealQuery, ValidateVoucherQuery, RedeemVoucherCommand, SaveDealCommand],
})
export class PromotionsModule {}
