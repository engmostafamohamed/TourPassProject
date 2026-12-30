import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

// A value import, not `import type`: Nest reads the constructor's metadata at runtime and an
// erased import leaves the global `Function` behind (D29).
import {
  ENQUIRIES_PER_WINDOW,
  ENQUIRY_WINDOW_MINUTES,
  SubmitEnquiryCommand,
} from '../../../modules/messaging/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  IpRateLimitGuard,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { enquiryBodySchema, type EnquiryBody } from './dto/enquiry.body.dto.js';
import { enquiryResponseSchema, type EnquiryResponseDto } from './dto/enquiry.response.dto.js';

/**
 * Writing to the team before booking anything (`UC-W08`).
 *
 * **Limited twice, and the two limits answer different questions.** Per IP, by the API's own
 * configured number, which is the guard `POST /waitlist` already wears — it is the cheapest
 * defence against one machine flooding the form. And per **address**, three in a quarter of an
 * hour, counted in `enquiries` itself: the IP limit is defeated by anybody with a few of them,
 * and the address is what the message is actually about. `D19`'s rule is that each feature's
 * limit is its own decision, and this is that decision written down (`D71`).
 *
 * Nothing is sent to the address a visitor types. The team's copy goes to a settings row, and
 * the visitor's confirmation is the screen — a form on a public site that emails whatever address
 * it is given is a way to send our mail to anybody.
 */
@ApiTags('content')
@Controller('contact')
export class ContactController {
  constructor(private readonly submitEnquiry: SubmitEnquiryCommand) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Send the team a message',
    description:
      'The contact form. The message is stored and the team is emailed a copy inside the same ' +
      'transaction, so a question that was accepted is a question somebody will see. Nothing is ' +
      'sent to the address in the body — the confirmation is the screen.\n\n' +
      `**Limited to ${String(ENQUIRIES_PER_WINDOW)} messages per address every ` +
      `${String(ENQUIRY_WINDOW_MINUTES)} minutes**, and per IP by this API's own configured ` +
      'number. Either refusal is a `RATE_LIMITED` carrying `details.retryAfterSeconds`, and the ' +
      'reply sets `Retry-After` to match.',
  })
  @ApiBodyFrom(enquiryBodySchema)
  @ApiCreatedResponse({
    description: 'The message was stored and the team has been written to.',
    schema: jsonSchema(enquiryResponseSchema),
  })
  @ApiProblemResponses({
    tooManyRequests:
      'Too many messages from this address or this network. `details.retryAfterSeconds` says ' +
      'how long to wait.',
    badGateway:
      '`UPSTREAM_FAILED`. No address is configured to receive enquiries, so there is nowhere to ' +
      'deliver this. Refused rather than accepted, because a message stored with nobody told is ' +
      'the one failure a contact page must not have.',
  })
  async send(
    @Body(new ZodValidationPipe(enquiryBodySchema)) body: EnquiryBody,
    @Req() req: Request,
  ): Promise<EnquiryResponseDto> {
    return this.submitEnquiry.run({
      name: body.name,
      email: body.email,
      message: body.message,
      programmeSlug: body.programme,
      locale: body.locale,
      // As Express reports it behind the configured proxy hops (`TP-85`). Null rather than a
      // socket address when nothing can say honestly: a column that sometimes holds the proxy is
      // worse than one that is sometimes empty.
      ip: req.ip ?? null,
    });
  }
}
