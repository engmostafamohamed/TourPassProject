import { Module } from '@nestjs/common';

import { ListProgrammesQuery } from './application/queries/list-programmes.query.js';

/**
 * The catalogue: programmes, their cities, days and media.
 *
 * It owns those tables and is the only module that reads them directly. A portal reaches it
 * through `index.ts` and never through a file inside it (INFRASTRUCTURE.md §6.4), which
 * dependency-cruiser enforces.
 */
@Module({
  providers: [ListProgrammesQuery],
  exports: [ListProgrammesQuery],
})
export class CatalogModule {}
