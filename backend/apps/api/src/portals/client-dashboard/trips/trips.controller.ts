import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

// Value imports, not `import type`: see the note in `auth/auth.controller.ts`.
import { BOOKING_REF, GetMyTripQuery, type MyTrip } from '../../../modules/booking/index.js';
import { CustomerId, RequireActor } from '../../../platform/auth/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { tripResponseSchema } from './dto/trip.response.dto.js';

/**
 * `TP-EG11-3201`. The pattern is `BOOKING_REF`, from the module that mints one, so this route
 * cannot start refusing references the booking module happily creates.
 */
const bookingRefSchema = z
  .string()
  .regex(BOOKING_REF, 'A booking reference looks like TP-EG11-3201.')
  .describe('The booking reference, as it appears in the confirmation email.')
  .meta({ example: 'TP-EG11-3201' });

/**
 * A customer's own trips (`UC-B10`, `TP-49`).
 *
 * This is where the confirmation email's *"Open my trip"* button lands. The address it carries is
 * `${PUBLIC_APP_URL}/trips/<ref>` — a page of the client dashboard, which then asks this route
 * for what to show. Until now that button went nowhere.
 *
 * `@RequireActor('customer')` is the whole of criterion 1's *"signing in first if I am not
 * already"* on this side: a visitor with no session gets 401, and the dashboard's router is what
 * turns that into the sign-in page and back again (`return-to.ts`, `TP-272`).
 */
@ApiTags('trips')
@Controller('trips')
@RequireActor('customer')
export class TripsController {
  constructor(private readonly myTrip: GetMyTripQuery) {}

  @Get(':ref')
  @ApiOperation({
    summary: 'Open my trip',
    description:
      'One booking of the signed-in account, with its dates, everyone travelling, the extras ' +
      'bought, what has been paid, what is still owed and the day the rest falls due.\n\n' +
      '**A reference that belongs to somebody else answers 404, not 403.** The signed-in ' +
      'customer is part of the lookup rather than a check after it, so there is nothing to ' +
      'return; and 403 would say *that reference exists and is not yours*, which hands back the ' +
      'guessing game a random reference exists to close.',
  })
  @ApiParamFrom('ref', bookingRefSchema)
  @ApiOkResponse({ description: 'The trip.', schema: jsonSchema(tripResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no trip with that reference.',
  })
  async open(
    @CustomerId() customerId: string,
    @Param('ref', new ZodValidationPipe(bookingRefSchema)) ref: string,
  ): Promise<MyTrip> {
    return this.myTrip.run(customerId, ref);
  }
}
