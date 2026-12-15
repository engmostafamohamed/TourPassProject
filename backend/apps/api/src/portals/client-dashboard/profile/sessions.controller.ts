import { Controller, Delete, Get, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

// A value import, not `import type`: see the note in `auth/auth.controller.ts`.
import {
  CustomerId,
  RequireActor,
  SessionService,
  type SessionSummary,
} from '../../../platform/auth/index.js';
import { ApiProblemResponses, jsonSchema } from '../../../platform/http/index.js';
import { sessionListResponseSchema } from './dto/session.response.dto.js';

/**
 * Where this account is signed in, and ending the sessions that are not this one.
 *
 * This is the half of `D13` that a database session buys and a stateless token cannot: the rows
 * exist, so they can be listed and withdrawn. A JWT can only be waited out.
 */
@ApiTags('profile')
@Controller('sessions')
@RequireActor('customer')
export class SessionsController {
  constructor(private readonly sessions: SessionService) {}

  @Get()
  @ApiOperation({
    summary: 'Where I am signed in',
    description:
      'Every session of this account that can still be used, newest first, with the one this ' +
      'request came from marked `current`. Revoked and expired rows are kept in the table — ' +
      '"this session ended at 14:02" is worth having during a support call — and are not listed ' +
      'here, because a list of devices is a list of the ones that still work.',
  })
  @ApiOkResponse({
    description: "This account's live sessions.",
    schema: jsonSchema(sessionListResponseSchema),
  })
  @ApiProblemResponses({ unauthorized: 'No session, or one that has expired or been revoked.' })
  async list(@CustomerId() customerId: string, @Req() req: Request): Promise<SessionSummary[]> {
    return this.sessions.listFor('customer', customerId, req);
  }

  @Delete()
  @ApiOperation({
    summary: 'Sign out of my other devices',
    description:
      'Revokes every session of this account **except this one**, and answers with how many were ' +
      'ended. The browser that pressed it stays signed in — signing it out too is `POST ' +
      '/auth/sign-out`, and doing both from one button is how someone locks themselves out of ' +
      'the page they are reading.',
  })
  @ApiOkResponse({
    description: 'How many other sessions were ended.',
    schema: { type: 'object', required: ['ended'], properties: { ended: { type: 'integer', example: 2 } } },
  })
  @ApiProblemResponses({ unauthorized: 'No session, or one that has expired or been revoked.' })
  async revokeOthers(@CustomerId() customerId: string, @Req() req: Request): Promise<{ ended: number }> {
    const ended = await this.sessions.revokeOthersFor('customer', customerId, req);
    return { ended };
  }
}
