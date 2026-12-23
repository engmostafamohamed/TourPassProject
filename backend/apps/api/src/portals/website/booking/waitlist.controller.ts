import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JoinWaitlistCommand } from '../../../modules/availability/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  IpRateLimitGuard,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { joinWaitlistBodySchema, type JoinWaitlistBody } from './dto/join-waitlist.body.dto.js';
import {
  waitlistEntryResponseSchema,
  type WaitlistEntryResponseDto,
} from './dto/waitlist-entry.response.dto.js';

/**
 * Waiting for a seat on a date this party cannot book (`UC-B07`).
 *
 * **Rate limited per IP**, which no other website endpoint is. `D19` says each feature's limit is
 * its own issue, and this is the feature that most needs one: it is the first public, unsigned-in
 * endpoint whose whole purpose is to store an address the product will later **send email to**, so
 * an unlimited one is a mailing list anybody can write into. The number is the API's configured
 * `RATE_LIMIT_IP_MAX` rather than a figure invented here — putting the decision in a controller is
 * the thing `D19` exists to stop — and the counter is this route's own, because
 * `@nestjs/throttler` keys on the handler as well as the tracker.
 */
@ApiTags('booking')
@Controller('waitlist')
export class WaitlistController {
  constructor(private readonly joinWaitlist: JoinWaitlistCommand) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Join the waitlist of a date this party cannot book',
    description:
      'For a departure with no room for this group — which is every party on a date with no ' +
      'seats left, and a party of four on one with two. When seats free up the oldest entries ' +
      'that fit are offered them by email (`UC-J03`). One entry per address per departure: a ' +
      'second attempt answers `alreadyWaiting` and writes nothing, so the form can be submitted ' +
      'twice without making two of anybody. Refused with `WAITLIST_NOT_NEEDED` when there is ' +
      'room right now, which means the page was reading a stale count and the answer is to book.',
  })
  @ApiBodyFrom(joinWaitlistBodySchema)
  @ApiCreatedResponse({
    description: 'The entry, new or the one already there.',
    schema: jsonSchema(waitlistEntryResponseSchema),
  })
  @ApiProblemResponses({
    notFound: 'No such published programme, or no departure on that date.',
    conflict:
      '`DEPARTURE_CLOSED` when the date is past its cut-off, blacked out or closed. ' +
      '`WAITLIST_NOT_NEEDED` when there is room for this party right now.',
    tooManyRequests: 'Too many joins from this network. `details.retryAfterSeconds` says how long.',
  })
  async join(
    @Body(new ZodValidationPipe(joinWaitlistBodySchema)) body: JoinWaitlistBody,
  ): Promise<WaitlistEntryResponseDto> {
    const joined = await this.joinWaitlist.run(
      {
        programmeSlug: body.programme,
        date: body.date,
        name: body.name,
        email: body.email,
        phone: body.phone,
        travellers: body.travellers,
        locale: body.locale,
      },
      new Date(),
    );

    return {
      entryId: joined.entryId,
      date: joined.date,
      travellers: joined.travellers,
      alreadyWaiting: joined.alreadyWaiting,
    };
  }
}
