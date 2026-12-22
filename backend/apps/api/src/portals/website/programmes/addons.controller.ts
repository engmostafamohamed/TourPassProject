import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ListProgrammeAddonsQuery, type ProgrammeAddon } from '../../../modules/catalog/index.js';
import { ResolveCurrencyQuery } from '../../../modules/settings/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { currencyQuerySchema, type CurrencyQueryDto } from '../settings/dto/currency.query.dto.js';
import { addonsResponseSchema } from './dto/addons.response.dto.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';

/**
 * The extras one programme offers.
 *
 * Its own controller for the reason the departures have one: an event add-on's nights sell out
 * while somebody is reading the page, so this is the half that can be refreshed on its own.
 */
@ApiTags('programmes')
@Controller('programmes/:slug/addons')
export class AddonsController {
  constructor(
    private readonly listAddons: ListProgrammeAddonsQuery,
    private readonly resolveCurrency: ResolveCurrencyQuery,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List add-ons',
    description:
      'Every active add-on the programme sells, with the unit its price is per, whether it is ' +
      'preselected, whether it can be removed, and which other add-ons it competes with. An ' +
      'add-on sold by the night carries the nights still worth offering; one sold by the night ' +
      'with none left is not returned at all. 404 for an unknown or unpublished programme, as ' +
      'the programme endpoint does.',
  })
  @ApiOkResponse({
    description: 'The add-ons, by code.',
    schema: jsonSchema(addonsResponseSchema),
  })
  @ApiParamFrom('slug', programmeSlugSchema)
  @ApiQueriesFrom(currencyQuerySchema)
  @ApiProblemResponses({ notFound: 'No such published programme.' })
  async list(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
    @Query(new ZodValidationPipe(currencyQuerySchema)) query: CurrencyQueryDto,
  ): Promise<ProgrammeAddon[]> {
    return this.listAddons.run(slug, new Date(), await this.resolveCurrency.run(query.currency));
  }
}
