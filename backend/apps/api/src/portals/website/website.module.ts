import { Module } from '@nestjs/common';

import { CatalogModule } from '../../modules/catalog/index.js';
import { ProgrammeController } from './programmes/programme.controller.js';
import { ProgrammesController } from './programmes/programmes.controller.js';

/**
 * The public website's HTTP surface, under `/api/v1/website`.
 *
 * It imports only the domain modules it actually uses, so what the website can reach is
 * visible in one list rather than inherited from a module that imports everything.
 */
@Module({
  imports: [CatalogModule],
  controllers: [ProgrammesController, ProgrammeController],
})
export class WebsiteModule {}
