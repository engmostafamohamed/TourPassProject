import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

import { FindWaitlistOfferQuery, JoinWaitlistCommand } from '../../../modules/availability/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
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
import {
  waitlistOfferResponseSchema,
  type WaitlistOfferResponseDto,
} from './dto/waitlist-offer.response.dto.js';

/**
 * The token out of the email's link: 43 characters of base64url from 32 random bytes.
 *
 * Bounded generously rather than exactly, the same as the body field. An exact length in a
 * published schema is a free hint to anybody probing the format, and the lookup is a hash
 * comparison a wrong length could never pass; what the bound is really for is refusing a
 * megabyte of path before it reaches the database.
 */
const offerTokenSchema = z
  .string()
  .min(1)
  .max(200)
  .describe('The offer token out of the booking link in the email.')
  .meta({ example: 'Qk9vZmZlci10b2tlbi1leGFtcGxlLTMyLWJ5dGVzLWJhc2U2NHVybA' });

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
  constructor(
    private readonly joinWaitlist: JoinWaitlistCommand,
    private readonly findOffer: FindWaitlistOfferQuery,
  ) {}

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

  /**
   * **The only way the booking link in an offer email can work.**
   *
   * Those seats are held, so `GET /programmes/:slug/departures` reports that date as full — which
   * is right, because they are not available to anybody who has not been offered them. A page
   * that read the date picker and nothing else would therefore tell the party holding the offer
   * that their own date has no room. This says otherwise, and only to somebody holding the token.
   *
   * It is **not** rate limited per IP, unlike the join above. A traveller follows this link from
   * their inbox, and a shared network — a hotel, an office — would make one person's clicks spend
   * everybody's allowance on the one route that must work (`D19` open item 1). Guessing is not
   * the risk it defends against anyway: the token is 32 random bytes.
   */
  @Get('offers/:token')
  @ApiOperation({
    summary: 'Read the waitlist offer a booking link carries',
    description:
      'What the link in a "a seat is free on your date" email points at: the programme, the ' +
      'date, how many seats are held and when the hold lapses. The booking flow opens on that ' +
      'date and sends the same token back as `offerToken`, which is what spends the hold ' +
      '(`UC-J03`).\n\n' +
      '**A token nobody ever had and one already spent get the same `404`**, so neither reveals ' +
      'the other. An offer whose day has passed is `OFFER_EXPIRED` instead, which is a different ' +
      'fact worth telling: those seats really were theirs, and the page can say so and offer the ' +
      'waitlist again rather than implying the email was never real.',
  })
  @ApiParamFrom('token', offerTokenSchema)
  @ApiOkResponse({
    description: 'The offer, with the date and party to open the booking flow on.',
    schema: jsonSchema(waitlistOfferResponseSchema),
  })
  @ApiProblemResponses({
    notFound: 'No open offer with that token — mistyped, or already used.',
    conflict: '`OFFER_EXPIRED` when the offer was real and its day has passed.',
  })
  async offer(
    @Param('token', new ZodValidationPipe(offerTokenSchema)) token: string,
  ): Promise<WaitlistOfferResponseDto> {
    return this.findOffer.run(token, new Date());
  }
}
