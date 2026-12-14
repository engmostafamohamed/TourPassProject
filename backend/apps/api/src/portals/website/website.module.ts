import { Module } from '@nestjs/common';

import { AvailabilityModule } from '../../modules/availability/index.js';
import { CatalogModule } from '../../modules/catalog/index.js';
import { PricingModule } from '../../modules/pricing/index.js';
import { DeparturesController } from './programmes/departures.controller.js';
import { ProgrammeController } from './programmes/programme.controller.js';
import { ProgrammesController } from './programmes/programmes.controller.js';
import { QuoteController } from './programmes/quote.controller.js';
import { ReviewsController } from './programmes/reviews.controller.js';

/**
 * The public website's HTTP surface, under `/api/v1/website`.
 *
 * It imports only the domain modules it actually uses, so what the website can reach is
 * visible in one list rather than inherited from a module that imports everything.
 */
@Module({
  imports: [CatalogModule, AvailabilityModule, PricingModule],
  controllers: [
    ProgrammesController,
    ProgrammeController,
    DeparturesController,
    ReviewsController,
    QuoteController,
  ],
})
export class WebsiteModule {}
