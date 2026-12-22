import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: `emitDecoratorMetadata` writes this class into the
// constructor's metadata and Nest resolves the dependency from it. An editor that
// "organises" it into `import type` leaves an application that cannot start while tsc and
// ESLint stay green — `src/app.module.spec.ts` is the test that catches it.
import { ListProgrammesQuery, type ProgrammeList } from '../../../modules/catalog/index.js';
import { ResolveCurrencyQuery } from '../../../modules/settings/index.js';
import {
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { programmeListQuerySchema, type ProgrammeListQueryDto } from './dto/programme-list.query.dto.js';
import { programmeListResponseSchema } from './dto/programme.response.dto.js';

/**
 * The public programme list.
 *
 * HTTP only: it reads the query string, hands the values to the catalogue and returns what
 * comes back. No Prisma, no rule about what a visitor may see — that one is in the catalogue's
 * domain, where the admin's preview will reach the same answer (INFRASTRUCTURE.md §6.4).
 *
 * No `@RequireActor`: this is the public website, and a visitor has no session. Every route
 * declares what it needs and one that declares nothing is open on purpose (D39) — here that is
 * the intent, and it is the reason the guards are registered globally rather than per
 * controller.
 */
@ApiTags('programmes')
@Controller('programmes')
export class ProgrammesController {
  constructor(
    private readonly listProgrammes: ListProgrammesQuery,
    private readonly resolveCurrency: ResolveCurrencyQuery,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List programmes',
    description:
      'Published programmes, and scheduled ones whose moment has come. Drafts and archived ' +
      'programmes are never returned. `priceFromMinor` is the stored base price in minor units, ' +
      'not a quote: a quote depends on dates, travellers and add-ons.',
  })
  @ApiQueriesFrom(programmeListQuerySchema)
  @ApiOkResponse({
    description: 'The matching programmes, and how many matched in total.',
    schema: jsonSchema(programmeListResponseSchema),
  })
  @ApiProblemResponses()
  async list(
    @Query(new ZodValidationPipe(programmeListQuerySchema)) query: ProgrammeListQueryDto,
  ): Promise<ProgrammeList> {
    const currency = await this.resolveCurrency.run(query.currency);

    return this.listProgrammes.run(
      {
        type: query.type,
        city: query.city,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        minNights: query.minNights,
        maxNights: query.maxNights,
        search: query.search,
        featuredOnly: query.featured,
      },
      { limit: query.limit, offset: query.offset },
      new Date(),
      currency,
    );
  }
}
