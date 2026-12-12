import { Module } from '@nestjs/common';

import { CatalogModule } from '../catalog/index.js';
import { ListDeparturesQuery } from './application/queries/list-departures.query.js';

/**
 * Departures, seats and the waitlist: what is open to book and on which date.
 *
 * It imports the catalogue because "may a visitor see this programme" is the catalogue's rule
 * and must not be written twice — a departure of an unpublished programme has to be as
 * invisible as the programme.
 */
@Module({
  imports: [CatalogModule],
  providers: [ListDeparturesQuery],
  exports: [ListDeparturesQuery],
})
export class AvailabilityModule {}
