import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DomainError } from '@tourpass/shared';

import { CreateBookingCommand, type CreatedBooking } from '../../../modules/booking/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { IdempotencyService } from '../../../platform/idempotency/index.js';
import { bookingResponseSchema } from './dto/booking.response.dto.js';
import { createBookingBodySchema, type CreateBookingBodyDto } from './dto/create-booking.body.dto.js';

/** Long enough to be unguessable, short enough to fit in a header a browser will send. */
const IDEMPOTENCY_KEY_MIN = 8;
const IDEMPOTENCY_KEY_MAX = 200;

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
  constructor(
    private readonly createBooking: CreateBookingCommand,
    private readonly idempotency: IdempotencyService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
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
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A value the browser makes once per attempt and reuses on every retry of it. Pressing ' +
      '"Pay" twice sends the same key, and the second press returns the first booking.',
    example: '0f8c3a2e-7b1d-4a9f-8c6e-2d5a1b3c4d5e',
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
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<CreatedBooking> {
    const key = (idempotencyKey ?? '').trim();

    // Required, not optional-with-a-fallback. A fallback would be a key the server invented,
    // which cannot match the retry of a request the server never saw — the one case that
    // matters. Refusing is honest: the caller has to decide what identifies its attempt.
    if (key.length < IDEMPOTENCY_KEY_MIN || key.length > IDEMPOTENCY_KEY_MAX) {
      throw new DomainError(
        'VALIDATION_FAILED',
        `Send an Idempotency-Key header of ${String(IDEMPOTENCY_KEY_MIN)} to ${String(IDEMPOTENCY_KEY_MAX)} characters.`,
        { header: 'Idempotency-Key' },
      );
    }

    return this.idempotency.once('website.bookings.create', key, body, () =>
      this.createBooking.run({
        programmeSlug: body.programme,
        date: body.date,
        adults: body.adults,
        children: body.children,
        infants: body.infants,
        singleRooms: body.singleRooms,
        addons: body.addons,
        lead: body.lead,
        travellers: body.travellers,
      }),
    );
  }
}
