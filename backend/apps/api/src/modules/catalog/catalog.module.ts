import { Module } from '@nestjs/common';

import { StorageModule } from '../../platform/storage/index.js';
import { AuditModule } from '../audit/index.js';
import { MediaModule } from '../media/index.js';
import { ReviewsModule } from '../reviews/index.js';
import { SettingsModule } from '../settings/index.js';
import { CreateProgrammeCommand } from './application/commands/create-programme.command.js';
import { PublishProgrammeCommand } from './application/commands/publish-programme.command.js';
import { SaveItineraryCommand } from './application/commands/save-itinerary.command.js';
import { SavePoliciesCommand } from './application/commands/save-policies.command.js';
import { SetProgrammePhotosCommand } from './application/commands/set-programme-photos.command.js';
import { UpdateProgrammeCommand } from './application/commands/update-programme.command.js';
import { AdminProgrammeListQuery, AdminProgrammeQuery } from './application/queries/admin-programme.query.js';
import { GetProgrammeQuery } from './application/queries/get-programme.query.js';
import { ProgrammeTypesQuery } from './application/queries/programme-types.query.js';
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
  // `AuditModule` because every save records its own row inside its own transaction (`TP-55`),
  // and `SettingsModule` because a new programme is priced in the default currency (`D50`).
  // Both import nothing from here, which is the only direction that cannot make a cycle.
  // `MediaModule` since `TP-56`: a photograph on a programme is a `media_assets` row, which
  // `modules/media` owns, and `programme_media` — the link and its order — is the catalogue's.
  imports: [AuditModule, MediaModule, ReviewsModule, SettingsModule, StorageModule],
  providers: [
    CreateProgrammeCommand,
    UpdateProgrammeCommand,
    PublishProgrammeCommand,
    SaveItineraryCommand,
    SavePoliciesCommand,
    SetProgrammePhotosCommand,
    AdminProgrammeQuery,
    AdminProgrammeListQuery,
    ProgrammeTypesQuery,
    ListProgrammesQuery,
    GetProgrammeQuery,
    GetProgrammeReviewsQuery,
    ListCitiesQuery,
    ListPlacesQuery,
    ListProgrammeAddonsQuery,
  ],
  exports: [
    CreateProgrammeCommand,
    UpdateProgrammeCommand,
    PublishProgrammeCommand,
    SaveItineraryCommand,
    SavePoliciesCommand,
    SetProgrammePhotosCommand,
    AdminProgrammeQuery,
    AdminProgrammeListQuery,
    ProgrammeTypesQuery,
    ListProgrammesQuery,
    GetProgrammeQuery,
    GetProgrammeReviewsQuery,
    ListCitiesQuery,
    ListPlacesQuery,
    ListProgrammeAddonsQuery,
  ],
})
export class CatalogModule {}
