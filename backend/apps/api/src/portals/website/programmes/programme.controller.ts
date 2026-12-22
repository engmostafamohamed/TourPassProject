import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: `emitDecoratorMetadata` writes this class into the
// constructor's metadata and Nest resolves the dependency from it. An editor that
// "organises" it into `import type` leaves an application that cannot start while tsc and
// ESLint stay green — `src/app.module.spec.ts` is the test that catches it.
import { GetProgrammeQuery, type ProgrammeDetail } from '../../../modules/catalog/index.js';
import { ResolveCurrencyQuery } from '../../../modules/settings/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { currencyQuerySchema, type CurrencyQueryDto } from '../settings/dto/currency.query.dto.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';
import { programmeResponseSchema } from './dto/programme.response.dto.js';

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
  constructor(
    private readonly getProgramme: GetProgrammeQuery,
    private readonly resolveCurrency: ResolveCurrencyQuery,
  ) {}

  @Get(':slug')
  @ApiOperation({
    summary: 'Get a programme',
    description:
      'Returns 404 for an unknown slug and for one that exists but is a draft, archived or ' +
      'scheduled for later — the same answer on purpose, so the endpoint does not reveal which ' +
      'slugs are being prepared.',
  })
  @ApiOkResponse({
    description: 'The programme, with its itinerary, guide and booking terms.',
    schema: jsonSchema(programmeResponseSchema),
  })
  @ApiParamFrom('slug', programmeSlugSchema)
  @ApiProblemResponses({
    notFound:
      'No such published programme. The same answer for a draft, an archived one and one scheduled for later.',
  })
  async read(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
    @Query(new ZodValidationPipe(currencyQuerySchema)) query: CurrencyQueryDto,
  ): Promise<ProgrammeDetail> {
    return this.getProgramme.run(slug, new Date(), await this.resolveCurrency.run(query.currency));
  }
}
