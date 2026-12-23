import { Module } from '@nestjs/common';

import { CatalogModule } from '../catalog/index.js';
import { GenerateDeparturesCommand } from './application/commands/generate-departures.command.js';
import { JoinWaitlistCommand } from './application/commands/join-waitlist.command.js';
import { TakeSeatsCommand } from './application/commands/take-seats.command.js';
import { ListDeparturesQuery } from './application/queries/list-departures.query.js';
import { RollDepartureHorizonJob } from './jobs/roll-departure-horizon.job.js';

/**
 * Departures, seats and the waitlist: what is open to book and on which date.
 *
 * It imports the catalogue because "may a visitor see this programme" is the catalogue's rule
 * and must not be written twice — a departure of an unpublished programme has to be as
 * invisible as the programme.
 */
@Module({
  imports: [CatalogModule],
  providers: [
    ListDeparturesQuery,
    TakeSeatsCommand,
    GenerateDeparturesCommand,
    JoinWaitlistCommand,
    RollDepartureHorizonJob,
  ],
  exports: [ListDeparturesQuery, TakeSeatsCommand, GenerateDeparturesCommand, JoinWaitlistCommand],
})
export class AvailabilityModule {}
