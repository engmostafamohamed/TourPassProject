import { Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

// Value imports, not `import type`: see the note in `auth/auth.controller.ts`.
import { BOOKING_REF, CancellationPreviewQuery } from '../../../modules/booking/index.js';
import { CancelTripCommand } from '../../../modules/payments/index.js';
import { CustomerId, RequireActor } from '../../../platform/auth/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { cancelledTripSchema, CANCELLED_TRIP_FROM, type CancelledTripDto } from './dto/cancel-trip.dto.js';
import {
  cancellationPreviewSchema,
  CANCELLATION_PREVIEW_FROM,
  type CancellationPreviewDto,
} from './dto/cancellation-preview.response.dto.js';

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
 * Cancelling a trip (`UC-B13`, `TP-52`).
 *
 * **Two routes, and the first one is the whole of criterion 1.** A traveller sees what they will
 * get back *before* they confirm, and that figure comes from the policy the booking agreed to
 * (`D7`) rather than from the programme as it reads today. The preview changes nothing: it is
 * safe to open, safe to reload, and the decision is taken again inside the cancellation itself.
 *
 * **There is no request body on either.** Nothing is chosen — what comes back is what the policy
 * says — so a body would only be something for a caller to get wrong or to try (`D7`, `D58`).
 *
 * **The customer is part of the lookup, not a check after it** (`D55`). Another customer's
 * reference has nothing to answer with and gets `404`, never `403`: a 403 would say *that
 * reference exists and is not yours*, which is the guessing game `TP-41`'s random reference
 * exists to close.
 */
@ApiTags('trips')
@Controller('trips/:ref')
@RequireActor('customer')
export class CancellationController {
  constructor(
    private readonly preview: CancellationPreviewQuery,
    private readonly cancelTrip: CancelTripCommand,
  ) {}

  @Get('cancellation-preview')
  @ApiOperation({
    summary: 'What cancelling this trip would do',
    description:
      'Answers with the refund the booking‘s **saved** policy gives back if the trip were ' +
      'cancelled now, why it comes to that, and whether it can be cancelled at all.\n\n' +
      'A trip that has already started, or one already cancelled, answers `200` with `problem` ' +
      'set rather than an error: this is a page somebody opened to read, and the reason beside ' +
      'the dates is more use to them than a refusal. 404 when this account has no such trip.',
  })
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiOkResponse({
    description: 'The refund, and whether it may be cancelled.',
    schema: jsonSchema(cancellationPreviewSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no trip with that reference.',
  })
  async cancellationPreview(
    @CustomerId() customerId: string,
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
  ): Promise<CancellationPreviewDto> {
    return CANCELLATION_PREVIEW_FROM(await this.preview.run(customerId, ref));
  }

  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel this trip',
    description:
      'Cancels the booking, gives its seats back to the departure, and sends the refund the ' +
      'saved policy decided. **The cancellation is committed before any money moves** (`D59`): a ' +
      'provider that will not answer leaves the trip cancelled and the refund owed, never the ' +
      'other way round.\n\n' +
      'A credit note is issued for the whole refund, in its own `TPC` series (`D57`) — one per ' +
      'cancellation, however many transactions the money comes out of. When the policy gives ' +
      'nothing back, `refundMinor` is `0` and `refundReason` says why.\n\n' +
      '404 when this account has no such trip. 409 when it has already started or is already ' +
      'cancelled.',
  })
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiOkResponse({
    description: 'What the cancellation did.',
    schema: jsonSchema(cancelledTripSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no trip with that reference.',
    conflict: 'That trip has already started, or has already been cancelled.',
  })
  async cancel(
    @CustomerId() customerId: string,
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
  ): Promise<CancelledTripDto> {
    return CANCELLED_TRIP_FROM(await this.cancelTrip.run(customerId, ref));
  }
}
