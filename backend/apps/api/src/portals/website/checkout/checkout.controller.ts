import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

import { BOOKING_REF } from '../../../modules/booking/index.js';
import {
  CreatePaymentIntentCommand,
  PaymentStatusQuery,
  type BookingPaymentStatus,
  type StartedPayment,
} from '../../../modules/payments/index.js';
import { ConfigService } from '../../../platform/config/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { createPaymentBodySchema, type CreatePaymentBodyDto } from './dto/create-payment.body.dto.js';
import { paymentStatusSchema, startedPaymentSchema } from './dto/payment.response.dto.js';

/**
 * `TP-EG11-3201`, as the booking endpoint answered with.
 *
 * The pattern is `BOOKING_REF`, from the module that mints a reference, and is not written out
 * again here: a controller with its own copy of the shape is a controller that can start
 * refusing references the booking module happily creates.
 */
const bookingRefSchema = z
  .string()
  .regex(BOOKING_REF, 'A booking reference looks like TP-EG11-3201.')
  .describe('The booking reference, as `POST /bookings` answered with.')
  .meta({ example: 'TP-EG11-3201' });

/**
 * Paying for a booking.
 *
 * Two routes and no session, because a visitor who has just booked has no account yet (`D38`
 * gives them one at the end). What protects the money is not who is asking: the amount is read
 * from the booking, and **only a signed webhook confirms anything** (`TP-101`).
 */
@ApiTags('booking')
@Controller('bookings/:ref/payments')
export class CheckoutController {
  constructor(
    private readonly startPayment: CreatePaymentIntentCommand,
    private readonly paymentStatus: PaymentStatusQuery,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Start a payment',
    description:
      'Creates a payment attempt and answers with the provider page to send the visitor to. ' +
      'The body says **deposit or full and nothing else** — the amount comes from what the ' +
      'booking was agreed at (`D7`). The deposit is offered once; after it, the rest is the ' +
      'balance. The booking moves to `pending_payment`, **never to `confirmed`**: only the ' +
      'signed webhook does that. 404 for an unknown reference, 409 when there is nothing left ' +
      'to pay or the deposit has already been taken.',
  })
  @ApiBodyFrom(createPaymentBodySchema)
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiOkResponse({ description: 'Where to pay.', schema: jsonSchema(startedPaymentSchema) })
  @ApiProblemResponses({
    notFound: 'No booking with that reference.',
    conflict: 'That booking is paid in full, or its deposit has already been paid.',
  })
  async start(
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
    @Body(new ZodValidationPipe(createPaymentBodySchema)) body: CreatePaymentBodyDto,
  ): Promise<StartedPayment> {
    return this.startPayment.run({
      ref,
      choice: body.choice,
      // Built here, not taken from the request: a `notificationUrl` a caller could choose is a
      // caller who can point our provider's callbacks at their own server.
      notificationUrl: `${this.config.publicApiUrl}/api/v1/webhooks/paymob`,
      returnUrl: `${this.config.publicWebsiteUrl}/book/payment-return?ref=${encodeURIComponent(ref)}`,
    });
  }

  @Get()
  @ApiOperation({
    summary: 'Get the payment status',
    description:
      'What the **webhook** has made true, which is the only thing that counts. Paymob says of ' +
      'the browser redirect: "Don\'t use the transaction response callback to update your ' +
      'order status" — anyone can call that URL with anything. A return page polls this until ' +
      'the booking reads `confirmed`, or until it gives up and says to check the email.',
  })
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiOkResponse({
    description: 'The booking and what has been paid.',
    schema: jsonSchema(paymentStatusSchema),
  })
  @ApiProblemResponses({ notFound: 'No booking with that reference.' })
  async status(
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
  ): Promise<BookingPaymentStatus> {
    return this.paymentStatus.run(ref);
  }
}
