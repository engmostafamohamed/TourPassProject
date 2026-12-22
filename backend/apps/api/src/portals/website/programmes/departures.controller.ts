import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ListDeparturesQuery, type Departures } from '../../../modules/availability/index.js';
import { ResolveCurrencyQuery } from '../../../modules/settings/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { departureListQuerySchema, type DepartureListQueryDto } from './dto/departure-list.query.dto.js';
import { departuresResponseSchema } from './dto/departures.response.dto.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';

/**
 * The dates a visitor can pick for one programme.
 *
 * Its own controller rather than a field on the programme: the list changes as people book
 * while the programme's description does not, so the page can refresh this on its own without
 * asking for the itinerary again.
 */
@ApiTags('programmes')
@Controller('programmes/:slug/departures')
export class DeparturesController {
  constructor(
    private readonly listDepartures: ListDeparturesQuery,
    private readonly resolveCurrency: ResolveCurrencyQuery,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List departures',
    description:
      'Dates still inside their booking window, with seats left. A date past its cut-off is ' +
      'not returned at all, and `onRequest` is true for a programme whose dates are arranged ' +
      'by hand. Ask with `travellers` and each date also says whether it has room for them, ' +
      'while `groupProblem` says whether that many may book at all. 404 for an unknown or ' +
      'unpublished programme, as the programme endpoint does.',
  })
  @ApiQueriesFrom(departureListQuerySchema)
  @ApiOkResponse({
    description: 'The open departures, soonest first.',
    schema: jsonSchema(departuresResponseSchema),
  })
  @ApiParamFrom('slug', programmeSlugSchema)
  @ApiProblemResponses({ notFound: 'No such published programme.' })
  async list(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
    @Query(new ZodValidationPipe(departureListQuerySchema)) query: DepartureListQueryDto,
  ): Promise<Departures> {
    return this.listDepartures.run(
      slug,
      query.limit,
      query.travellers ?? null,
      new Date(),
      await this.resolveCurrency.run(query.currency),
    );
  }
}
