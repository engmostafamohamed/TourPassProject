import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { GetProgrammeQuery } from '../../../modules/catalog/index.js';
import { type ProgrammeDetail } from '../../../modules/catalog/index.js';
import { ZodValidationPipe } from '../../../platform/http/index.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';

/**
 * One programme, by its slug.
 *
 * Separate from `ProgrammesController` because the list and the detail answer different
 * questions and will grow apart: the list gains sorting and paging, the detail gains
 * departures and reviews. One controller holding both ends up with everything.
 */
@ApiTags('programmes')
@Controller('programmes')
export class ProgrammeController {
  constructor(private readonly getProgramme: GetProgrammeQuery) {}

  @Get(':slug')
  @ApiOperation({
    summary: 'One published programme',
    description:
      'Returns 404 for an unknown slug and for one that exists but is a draft, archived or ' +
      'scheduled for later — the same answer on purpose, so the endpoint does not reveal which ' +
      'slugs are being prepared.',
  })
  @ApiOkResponse({ description: 'The programme, with its itinerary, guide and booking terms.' })
  async read(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
  ): Promise<ProgrammeDetail> {
    return this.getProgramme.run(slug);
  }
}
