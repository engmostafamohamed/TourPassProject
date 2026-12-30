import { Module } from '@nestjs/common';

import { AvailabilityModule } from '../../modules/availability/index.js';
import { CatalogModule } from '../../modules/catalog/index.js';
import { CmsModule } from '../../modules/cms/index.js';
import { ContactController } from './contact/contact.controller.js';
import { MessagingModule } from '../../modules/messaging/index.js';
import { PricingModule } from '../../modules/pricing/index.js';
import { ContentController } from './content/content.controller.js';
import { CitiesController } from './destinations/cities.controller.js';
import { PlacesController } from './destinations/places.controller.js';
import { DealsController } from './home/deals.controller.js';
import { BookingModule } from '../../modules/booking/index.js';
import { IdempotencyModule } from '../../platform/idempotency/index.js';
import { PaymentsModule } from '../../modules/payments/index.js';
import { ConfigModule } from '../../platform/config/index.js';
import { RateLimitModule } from '../../platform/http/index.js';
import { BookingsController } from './booking/bookings.controller.js';
import { QuotesController } from './booking/quotes.controller.js';
import { WaitlistController } from './booking/waitlist.controller.js';
import { CheckoutController } from './checkout/checkout.controller.js';
import { AddonsController } from './programmes/addons.controller.js';
import { DeparturesController } from './programmes/departures.controller.js';
import { ProgrammeController } from './programmes/programme.controller.js';
import { ProgrammesController } from './programmes/programmes.controller.js';
import { QuoteController } from './programmes/quote.controller.js';
import { ReviewsController } from './programmes/reviews.controller.js';
import { SettingsController } from './settings/settings.controller.js';
import { SettingsModule } from '../../modules/settings/index.js';

/**
 * The public website's HTTP surface, under `/api/v1/website`.
 *
 * It imports only the domain modules it actually uses, so what the website can reach is
 * visible in one list rather than inherited from a module that imports everything.
 */
@Module({
  imports: [
    CatalogModule,
    CmsModule,
    MessagingModule,
    AvailabilityModule,
    PricingModule,
    BookingModule,
    IdempotencyModule,
    PaymentsModule,
    SettingsModule,
    ConfigModule,
    // The per-IP half of `D19`, for `POST /waitlist` and `POST /contact`: the two public
    // endpoints here whose purpose is to store an address the product will later email. Imported
    // rather than registered globally, so what is limited is visible in the file that limits it.
    RateLimitModule,
  ],
  controllers: [
    ProgrammesController,
    ProgrammeController,
    DeparturesController,
    AddonsController,
    BookingsController,
    QuotesController,
    WaitlistController,
    CheckoutController,
    ReviewsController,
    QuoteController,
    CitiesController,
    PlacesController,
    DealsController,
    SettingsController,
    ContentController,
    ContactController,
  ],
})
export class WebsiteModule {}
