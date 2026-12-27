import { Module } from '@nestjs/common';

import { CatalogModule } from '../catalog/index.js';
import { NotificationsModule } from '../notifications/index.js';
import { ClaimWaitlistOfferCommand } from './application/commands/claim-waitlist-offer.command.js';
import { ExpireWaitlistOffersCommand } from './application/commands/expire-waitlist-offers.command.js';
import { GenerateDeparturesCommand } from './application/commands/generate-departures.command.js';
import { JoinWaitlistCommand } from './application/commands/join-waitlist.command.js';
import { OfferWaitlistSeatsCommand } from './application/commands/offer-waitlist-seats.command.js';
import { TakeSeatsCommand } from './application/commands/take-seats.command.js';
import { FindDeparturesWithWaitingQuery } from './application/queries/departures-with-waiting.query.js';
import { ListDeparturesQuery } from './application/queries/list-departures.query.js';
import { FindWaitlistOfferQuery } from './application/queries/waitlist-offer.query.js';
import { OfferWaitlistSeatsJob } from './jobs/offer-waitlist-seats.job.js';
import { RollDepartureHorizonJob } from './jobs/roll-departure-horizon.job.js';

/**
 * Departures, seats and the waitlist: what is open to book and on which date.
 *
 * It imports the catalogue because "may a visitor see this programme" is the catalogue's rule
 * and must not be written twice — a departure of an unpublished programme has to be as
 * invisible as the programme. It imports notifications because offering a freed seat and telling
 * the traveller about it are one transaction (`D36`): an offer written without its email holds
 * seats for somebody who was never told, for a full day.
 */
@Module({
  imports: [CatalogModule, NotificationsModule],
  providers: [
    ListDeparturesQuery,
    TakeSeatsCommand,
    GenerateDeparturesCommand,
    JoinWaitlistCommand,
    RollDepartureHorizonJob,
    ClaimWaitlistOfferCommand,
    ExpireWaitlistOffersCommand,
    OfferWaitlistSeatsCommand,
    FindDeparturesWithWaitingQuery,
    FindWaitlistOfferQuery,
    OfferWaitlistSeatsJob,
  ],
  exports: [
    ListDeparturesQuery,
    TakeSeatsCommand,
    GenerateDeparturesCommand,
    JoinWaitlistCommand,
    ClaimWaitlistOfferCommand,
    FindWaitlistOfferQuery,
  ],
})
export class AvailabilityModule {}
