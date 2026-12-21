import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateBookingCommand, type CreatedBooking } from '../../../modules/booking/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { Idempotent } from '../../../platform/idempotency/index.js';
import { bookingResponseSchema } from './dto/booking.response.dto.js';
import { createBookingBodySchema, type CreateBookingBodyDto } from './dto/create-booking.body.dto.js';

/**
 * Making a booking.
 *
 * The one unsafe route on the public website, and the only place a visitor's choices turn into
 * rows. It takes **no price**: the body says who is travelling and when, and every figure comes
 * back from the server (`D7`).
 */
@ApiTags('booking')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly createBooking: CreateBookingCommand) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  // One decorator for the interceptor, the scope and the header's place in the contract
  // (`TP-93`). It used to be twenty lines here — the header rule, the length check and the call
  // to `IdempotencyService` — which the next unsafe route would have had to copy.
  @Idempotent('website.bookings.create')
  @ApiOperation({
    summary: 'Create a booking',
    description:
      'Takes the seats under a row lock, attaches the booking to an existing customer where ' +
      'the email or phone matches one, and writes it `held` with the quote and the ' +
      'cancellation terms snapshotted onto it. **A booking is never created `confirmed`** — ' +
      'only a payment event moves it on (`D31 §2`). Send `Idempotency-Key` and a repeat of the ' +
      'same request returns the same booking rather than taking more seats; the same key with a ' +
      'different body is refused. 404 for an unknown programme or a date with no departure, ' +
      '409 when the seats went while the request was in flight.',
  })
  @ApiBodyFrom(createBookingBodySchema)
  @ApiCreatedResponse({
    description: 'The booking, held.',
    schema: jsonSchema(bookingResponseSchema),
  })
  @ApiProblemResponses({
    notFound: 'No such published programme, or no departure on that date.',
    conflict:
      'The seats went while this request was in flight (`DEPARTURE_FULL`), the departure is ' +
      'closed (`DEPARTURE_CLOSED`), or the same idempotency key is still being processed.',
  })
  async create(
    @Body(new ZodValidationPipe(createBookingBodySchema)) body: CreateBookingBodyDto,
  ): Promise<CreatedBooking> {
    return this.createBooking.run({
      programmeSlug: body.programme,
      date: body.date,
      adults: body.adults,
      children: body.children,
      infants: body.infants,
      singleRooms: body.singleRooms,
      addons: body.addons,
      lead: body.lead,
      travellers: body.travellers,
    });
  }
}
