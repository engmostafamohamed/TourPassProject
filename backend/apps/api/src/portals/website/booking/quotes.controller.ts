import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { StoreQuoteCommand } from '../../../modules/pricing/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { quoteBodySchema, type QuoteBodyDto } from './dto/quote.body.dto.js';
import { storedQuoteResponseSchema, type StoredQuoteResponseDto } from './dto/stored-quote.response.dto.js';

/**
 * Agreeing a price (`D31 §1`, `TP-369`).
 *
 * **Pricing a page is a read and lives elsewhere** — `GET /programmes/:slug/quote`, in the
 * programmes feature, called on every change to the booking form. This is the last step: the
 * figure the visitor is about to commit to, written down with an id and an expiry, so the booking
 * that follows can be checked against what they were actually shown instead of priced afresh and
 * called agreed.
 *
 * It is a `POST` and 201 because it creates a row. Nothing here takes a price (`D7`).
 */
@ApiTags('booking')
@Controller('quotes')
export class QuotesController {
  constructor(private readonly storeQuote: StoreQuoteCommand) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Store the quote a booking will be made against',
    description:
      'Prices the trip and saves the answer with an id and a 30-minute expiry. Send the id as ' +
      '`quoteId` on `POST /bookings`: the server prices again and compares, and a price that ' +
      'has moved is refused with `QUOTE_CHANGED` carrying both totals and a fresh quote to ' +
      'accept — never charged silently (`D31 §1`). Call it at the last step of the form; ' +
      '`GET /programmes/:slug/quote` is the one to call while the visitor is still choosing.',
  })
  @ApiBodyFrom(quoteBodySchema)
  @ApiCreatedResponse({
    description: 'The price, with the id a booking carries and the moment it stops standing.',
    schema: jsonSchema(storedQuoteResponseSchema),
  })
  @ApiProblemResponses({ notFound: 'No such published programme.' })
  async create(
    @Body(new ZodValidationPipe(quoteBodySchema)) body: QuoteBodyDto,
  ): Promise<StoredQuoteResponseDto> {
    const stored = await this.storeQuote.run(body.programme, {
      date: body.date,
      adults: body.adults,
      children: body.children,
      infants: body.infants,
      singleRooms: body.singleRooms,
      addons: body.addons,
      voucher: body.voucher,
    });

    return { quoteId: stored.id, expiresAt: stored.expiresAt, quote: stored.quote };
  }
}
