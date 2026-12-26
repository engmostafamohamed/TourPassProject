import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

// Value imports, not `import type`: see the note in `auth/auth.controller.ts`.
import { BOOKING_REF } from '../../../modules/booking/index.js';
import { CreatePaymentIntentCommand } from '../../../modules/payments/index.js';
import { CustomerId, RequireActor } from '../../../platform/auth/index.js';
import { ConfigService } from '../../../platform/config/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { balancePaymentSchema, BALANCE_PAYMENT_FROM, type BalancePaymentDto } from './dto/pay-balance.dto.js';

/**
 * `TP-EG11-3201`. The pattern is `BOOKING_REF`, from the module that mints one, so this route
 * cannot start refusing references the booking module happily creates.
 */
const bookingRefSchema = z
  .string()
  .regex(BOOKING_REF, 'A booking reference looks like TP-EG11-3201.')
  .describe('The booking reference, as it appears on the trip and in the confirmation email.')
  .meta({ example: 'TP-EG11-3201' });

/**
 * Paying the rest of a trip (`UC-B11`, `TP-50`).
 *
 * **There is no body, and that is the strongest form of `D7` this product has.** The website's
 * checkout at least asks *deposit or full*; here there is nothing to choose — what is owed is
 * owed — so the request names no amount, no currency and no choice, and there is nothing for a
 * caller to get wrong or to try. Everything comes from the booking's own snapshot.
 *
 * **A balance is paid from the account that owes it** (`D58`). The signed-in customer is part of
 * the lookup rather than a check after it, so somebody else's reference has nothing to return and
 * answers `404` — never `403`, which would say *that reference exists and is not yours* and hand
 * back the guessing game `TP-41`'s random reference exists to close (`D55`).
 */
@ApiTags('trips')
@Controller('trips/:ref/payments')
@RequireActor('customer')
export class PaymentsController {
  constructor(
    private readonly startPayment: CreatePaymentIntentCommand,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Pay the balance',
    description:
      'Starts a payment for **everything still owed** on one of my trips and answers with the ' +
      "provider page to go to. The amount is the booking's own `outstandingMinor`; the request " +
      'carries no amount at all.\n\n' +
      'The booking stays `confirmed` — it was confirmed by the deposit — and **only the signed ' +
      'webhook credits anything** (`TP-101`). Nothing is invoiced again: a booking is invoiced ' +
      'once, for the whole trip, when it becomes a sale (`D56`), so what this payment earns is a ' +
      'receipt. 404 when this account has no such trip, 409 when nothing is owed.',
  })
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiCreatedResponse({ description: 'Where to pay.', schema: jsonSchema(balancePaymentSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no trip with that reference.',
    conflict: 'That trip is paid in full.',
  })
  async payBalance(
    @CustomerId() customerId: string,
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
  ): Promise<BalancePaymentDto> {
    const started = await this.startPayment.run({
      ref,
      customerId,
      // `full` is *everything still owed*, which on a booking that has paid its deposit is the
      // balance — `amountFor` answers `kind: 'balance'` for exactly that case. There is no
      // third word for it, because a customer who owes nothing never sees this route and one
      // who owes something owes all of it (`D58`).
      choice: 'full',
      // Both built here, never taken from the request: a caller who could choose
      // `notificationUrl` is a caller who can point our provider's callbacks at their own server.
      notificationUrl: `${this.config.publicApiUrl}/api/v1/webhooks/paymob`,
      // Back to the trip, which is where the money is shown. `?paying=1` is a **hint to wait**,
      // not a claim of success: the page believes only what `GET /trips/:ref` says, because the
      // provider's redirect is a URL anybody can open with anything on it.
      returnUrl: `${this.config.publicAppUrl}/trips/${encodeURIComponent(ref)}?paying=1`,
    });

    return BALANCE_PAYMENT_FROM(started);
  }
}
