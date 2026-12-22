import { Module } from '@nestjs/common';

import { StorageModule } from '../../platform/storage/index.js';
import { ReviewsModule } from '../reviews/index.js';
import { GetProgrammeQuery } from './application/queries/get-programme.query.js';
import { ListCitiesQuery } from './application/queries/list-cities.query.js';
import { ListPlacesQuery } from './application/queries/list-places.query.js';
import { ListProgrammeAddonsQuery } from './application/queries/list-programme-addons.query.js';
import { GetProgrammeReviewsQuery } from './application/queries/programme-reviews.query.js';
import { ListProgrammesQuery } from './application/queries/list-programmes.query.js';

/**
 * The catalogue: programmes, their cities, days and media.
 *
 * It owns those tables and is the only module that reads them directly. A portal reaches it
 * through `index.ts` and never through a file inside it (INFRASTRUCTURE.md §6.4), which
 * dependency-cruiser enforces.
 *
 * It imports the reviews module because a programme's rating is made of reviews and the
 * reviews table is not the catalogue's to read.
 */
@Module({
  // The bucket, for a city's and a place's photograph. Imported here rather than global, so the
  // module that serves a file is the module whose imports say so (`TP-452`).
  imports: [ReviewsModule, StorageModule],
  providers: [
    ListProgrammesQuery,
    GetProgrammeQuery,
    GetProgrammeReviewsQuery,
    ListCitiesQuery,
    ListPlacesQuery,
    ListProgrammeAddonsQuery,
  ],
  exports: [
    ListProgrammesQuery,
    GetProgrammeQuery,
    GetProgrammeReviewsQuery,
    ListCitiesQuery,
    ListPlacesQuery,
    ListProgrammeAddonsQuery,
  ],
})
export class CatalogModule {}
