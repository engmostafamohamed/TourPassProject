import { Module } from '@nestjs/common';

import { SavePricingCommand } from './application/commands/save-pricing.command.js';
import { StoreQuoteCommand } from './application/commands/store-quote.command.js';
import { AgreedQuoteQuery } from './application/queries/agreed-quote.query.js';
import { DealOffersQuery } from './application/queries/deal-offers.query.js';
import { GetQuoteQuery } from './application/queries/get-quote.query.js';
import { PreviewQuoteQuery } from './application/queries/preview-quote.query.js';
import { ProgrammePricingQuery } from './application/queries/programme-pricing.query.js';
import { ExpireQuotesJob } from './jobs/expire-quotes.job.js';
import { AuditModule } from '../audit/index.js';
import { CatalogModule } from '../catalog/index.js';
import { PromotionsModule } from '../promotions/index.js';
import { SettingsModule } from '../settings/index.js';

/**
 * Pricing: the `pricing_rules` table, and every rule that turns a programme's base price into
 * a number somebody is charged.
 *
 * It is the one module that prices anything. The catalogue shows a programme's base price and
 * the booking module will record what was charged, but neither computes — a second copy of this
 * arithmetic is how two screens come to disagree about what a trip costs.
 *
 * It calls the catalogue (for "may a visitor see this programme" and the booking terms),
 * promotions (for the live deal) and settings (for the currencies and the company's payment
 * terms), and none of them calls back: the direction is the only one the boundary allows.
 */
@Module({
  // `AuditModule` because a planner's save of what a programme charges is a change somebody
  // has to be able to find afterwards (`UC-S05` criterion 3 of `UC-S02`'s family).
  imports: [AuditModule, CatalogModule, PromotionsModule, SettingsModule],
  providers: [
    GetQuoteQuery,
    DealOffersQuery,
    StoreQuoteCommand,
    AgreedQuoteQuery,
    ExpireQuotesJob,
    ProgrammePricingQuery,
    PreviewQuoteQuery,
    SavePricingCommand,
  ],
  exports: [
    GetQuoteQuery,
    DealOffersQuery,
    StoreQuoteCommand,
    AgreedQuoteQuery,
    ExpireQuotesJob,
    ProgrammePricingQuery,
    PreviewQuoteQuery,
    SavePricingCommand,
  ],
})
export class PricingModule {}
