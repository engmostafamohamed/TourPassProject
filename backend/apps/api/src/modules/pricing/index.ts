/**
 * Everything outside this module may use, and nothing else.
 *
 * The domain functions are exported beside the query because the booking transaction prices
 * again from the same rules, and the admin's preview asks the same questions — a second copy of
 * any of this is a screen that disagrees with the invoice.
 */
export { PricingModule } from './pricing.module.js';
export { DealOffersQuery, type DealOffer } from './application/queries/deal-offers.query.js';
export {
  GetQuoteQuery,
  type ProgrammeQuote,
  type PublicAddonLine,
  type QuoteRequest,
} from './application/queries/get-quote.query.js';
export { quote, type Quote, type QuoteBasis, type Travellers } from './domain/quote.js';
export { StoreQuoteCommand, type StoredQuoteResult } from './application/commands/store-quote.command.js';
export { AgreedQuoteQuery, type AgreedQuote } from './application/queries/agreed-quote.query.js';
export { ExpireQuotesJob } from './jobs/expire-quotes.job.js';
export {
  QUOTE_TTL_MINUTES,
  hasExpired,
  quoteExpiresAt,
  quotedRequestMismatch,
  type QuotedRequest,
  type QuotedRequestMismatch,
} from './domain/stored-quote.js';
export { amountsDue, daysBefore, type AmountsDue } from './domain/deposit.js';
export {
  addonQuote,
  type AddonLine,
  type AddonPick,
  type AddonPrice,
  type AddonQuote,
  type AddonUnit,
} from './domain/addon-quote.js';
export {
  NO_PRICING,
  pricingRulesOf,
  type PricingRuleKind,
  type PricingRuleRow,
  type ProgrammePricing,
} from './domain/pricing-rules.js';
export { pctOf, wholeUnits } from './domain/money.js';
export {
  ProgrammePricingQuery,
  type ProgrammePricingSheet,
} from './application/queries/programme-pricing.query.js';
export {
  PreviewQuoteQuery,
  type QuotePreview,
  type QuotePreviewRequest,
} from './application/queries/preview-quote.query.js';
export {
  SavePricingCommand,
  type PricingEditsInput,
  type SavedPricing,
} from './application/commands/save-pricing.command.js';
export {
  CHILD_PCT,
  MAX_CHILD_AGE,
  MAX_SEASONS,
  MAX_TIERS,
  NO_PRICING_EDITS,
  SEASON_PCT,
  TIER_PCT,
  editsFrom,
  pricingEditsProblem,
  rulesFrom,
  type ChildEdits,
  type PricingEdits,
  type SeasonEdits,
  type SingleRoomEdits,
  type TierEdits,
  type VehicleEdits,
} from './domain/rule-edits.js';
export { asRuleRows } from './domain/rule-rows.js';
