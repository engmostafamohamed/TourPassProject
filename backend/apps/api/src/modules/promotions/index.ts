/** Everything outside this module may use, and nothing else. */
export { PromotionsModule } from './promotions.module.js';
export { ActiveDealQuery } from './application/queries/active-deal.query.js';
export { RedeemVoucherCommand } from './application/commands/redeem-voucher.command.js';
export {
  VOUCHER_REFUSALS,
  ValidateVoucherQuery,
  type VoucherCheck,
  type VoucherRefusal,
} from './application/queries/validate-voucher.query.js';
export { liveDeal, NO_DEAL, type DealRow, type LiveDeal } from './domain/deal.js';
export { normaliseVoucherCode } from './domain/voucher-code.js';
export {
  VOUCHER_KINDS,
  VOUCHER_PROBLEMS,
  VOUCHER_SCOPES,
  voucherProblem,
  type VoucherKind,
  type VoucherProblem,
  type VoucherRow,
  type VoucherScope,
} from './domain/voucher.js';
