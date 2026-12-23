import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: `emitDecoratorMetadata` writes this class into the
// constructor's metadata and Nest resolves the dependency from it. An editor that "organises"
// this into `import type` leaves the application unable to start while tsc and ESLint stay
// green — see `src/app.module.spec.ts`, which is the test that catches it.
import { GetQuoteQuery, type ProgrammeQuote } from '../../../modules/pricing/index.js';
import { ResolveCurrencyQuery } from '../../../modules/settings/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';
import { addonPicksFrom, quoteQuerySchema, type QuoteQueryDto } from './dto/quote.query.dto.js';
import { quoteResponseSchema } from './dto/quote.response.dto.js';

/** One adult, when the page has not said who is travelling. */
const ONE_ADULT = 1;

/**
 * What a trip costs for a chosen date and a chosen group.
 *
 * The API calculates every price and the browser displays it — never the other way round (D7).
 * It is a `GET` and it stores nothing: a quote read on a page is not a promise, and the booking
 * transaction prices again from the same rules before it takes any money.
 */
@ApiTags('programmes')
@Controller('programmes/:slug/quote')
export class QuoteController {
  constructor(
    private readonly getQuote: GetQuoteQuery,
    private readonly resolveCurrency: ResolveCurrencyQuery,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get a price quote',
    description:
      'Returns the list price, what each rule took off, the trip total, the deposit and the ' +
      'day the balance falls due. 404 for an unknown or unpublished programme, and for a date ' +
      'with no departure — a price for a day nobody can travel is worse than no price. Omit ' +
      'the date for the standard price, with no season applied. Amounts are in minor units of ' +
      '`currency`, and `rate` is what they were priced at. `balanceDueNow` means the departure ' +
      'is nearer than the balance window, so `balanceDueOn` is today rather than a date gone by. ' +
      'A `voucher` code comes back under `voucher` with what it took off — or, if it cannot be ' +
      'used, with the reason and a discount of 0, because a mistyped code must still leave the ' +
      'page a price to show (`UC-B06`).',
  })
  @ApiQueriesFrom(quoteQuerySchema)
  @ApiOkResponse({
    description: 'Every number the page shows, and the rules that made them.',
    schema: jsonSchema(quoteResponseSchema),
  })
  @ApiParamFrom('slug', programmeSlugSchema)
  @ApiProblemResponses({
    notFound:
      'No such published programme, or no departure on that date — a price for a day nobody can travel is worse than no price.',
  })
  async get(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
    @Query(new ZodValidationPipe(quoteQuerySchema)) query: QuoteQueryDto,
  ): Promise<ProgrammeQuote> {
    return this.getQuote.run(
      slug,
      {
        date: query.date ?? null,
        adults: query.adults ?? ONE_ADULT,
        children: query.children ?? 0,
        infants: query.infants ?? 0,
        singleRooms: query.singleRooms ?? 0,
        addons: addonPicksFrom(query.addons),
        voucher: query.voucher ?? null,
      },
      new Date(),
      await this.resolveCurrency.run(query.currency),
    );
  }
}
