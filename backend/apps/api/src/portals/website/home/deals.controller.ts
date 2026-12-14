import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import. See the note in ../destinations/cities.controller.ts.
import { DealOffersQuery } from '../../../modules/pricing/index.js';
import type { DealOffer } from '../../../modules/pricing/index.js';
import { ApiProblemResponses, jsonSchema } from '../../../platform/http/index.js';
import { dealListResponseSchema } from './dto/deal.response.dto.js';

/**
 * The deals running right now, priced.
 *
 * Read by the ticker above the menu and by the home page's deals section. Each offer carries
 * the price before and after, because the browser decides no money (D7) and "−18%" on its own
 * tells a visitor nothing about what they would pay.
 *
 * A deal that has finished, been switched off or sold out at its discount is not returned at
 * all, so a page cannot show a countdown that has already run out.
 */
@ApiTags('deals')
@Controller('deals')
export class DealsController {
  constructor(private readonly dealOffers: DealOffersQuery) {}

  @Get()
  @ApiOperation({
    summary: 'The deals a visitor can take today',
    description:
      'Newest first, each with its programme, the price before and after, and when it ends. ' +
      '`endsAt` is null for a deal that runs until somebody switches it off — the prototype ' +
      'restarts that countdown and we do not, because a clock that never runs out is a lie ' +
      'about scarcity. `seatsLeft` is null when the deal is not limited.',
  })
  @ApiOkResponse({ description: 'The live deals, newest first.', schema: jsonSchema(dealListResponseSchema) })
  @ApiProblemResponses()
  async list(): Promise<DealOffer[]> {
    return this.dealOffers.run();
  }
}
