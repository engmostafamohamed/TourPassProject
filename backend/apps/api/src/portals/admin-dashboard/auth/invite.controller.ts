import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import { AcceptInviteCommand, TOTP_DIGITS } from '../../../modules/iam/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  IpRateLimitGuard,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  acceptInviteBodySchema,
  type AcceptInviteBodyDto,
  type OpenInviteResponseDto,
  openInviteResponseSchema,
} from '../team/dto/invite.body.dto.js';

const tokenParam = z
  .string()
  .min(20)
  .max(200)
  .describe('The one-time token out of the invitation email. It is in the link and nowhere else.');

/**
 * Accepting an invitation, which is **the only part of the back office nobody is signed in for**.
 *
 * It is on the admin portal because the account it finishes is a staff account, and outside the
 * permission guard because the person has no session to check — the same place
 * `/auth/password-reset` sits in the client dashboard. The token is what stands in for a
 * session, and it is good once.
 */
@ApiTags('auth')
@Controller('auth/invite')
export class InviteController {
  constructor(private readonly acceptInvite: AcceptInviteCommand) {}

  @Get(':token')
  // Per IP, because this is a public route that looks up a secret: without it the token is
  // guessable by volume rather than by length.
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Open an invitation',
    description:
      'What the page needs before anybody types: who the invitation is for, the role they are ' +
      'joining as, and **a fresh authenticator secret that is stored nowhere**. It is minted ' +
      'here rather than when the invitation was sent, because a secret written onto the invite ' +
      'would make a stolen email a working second factor; it is stored only once a code proves ' +
      'it reached an app. Opening the same invitation twice gives two different secrets, and ' +
      'whichever one the person scans is the one they send back.',
  })
  @ApiParamFrom('token', tokenParam)
  @ApiOkResponse({
    description: 'The invitation, and a secret to set up an authenticator with.',
    schema: jsonSchema(openInviteResponseSchema),
  })
  @ApiProblemResponses({
    notFound:
      '`INVITE_INVALID`. One answer for a token that names nothing, one that has expired and ' +
      'one already used: whoever holds a finished link learns only that it is finished.',
    tooManyRequests: '`RATE_LIMITED`. Too many attempts from this network.',
  })
  async open(
    @Param('token', new ZodValidationPipe(tokenParam)) token: string,
  ): Promise<OpenInviteResponseDto> {
    return this.acceptInvite.open(token);
  }

  @Post(':token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Accept an invitation',
    description:
      'Sets the password **and** the second factor together, and makes the account active — ' +
      'which is what "before first access" means in `UC-S20`. The ' +
      String(TOTP_DIGITS) +
      ' digits are checked against the secret this page was given, so switching 2FA on means an ' +
      'authenticator really holds it rather than a column being set. Nothing is signed in by ' +
      'this request: the person goes to the sign-in page and uses what they have just chosen, ' +
      'which is also the first proof that it works.',
  })
  @ApiParamFrom('token', tokenParam)
  @ApiBodyFrom(acceptInviteBodySchema)
  @ApiNoContentResponse({ description: 'The account is active. Sign in with the new password.' })
  @ApiProblemResponses({
    notFound: '`INVITE_INVALID`. Unknown, expired or already used — one answer for all three.',
    unauthorized: '`TWO_FACTOR_INVALID`. The code does not match the secret that was sent back.',
    tooManyRequests: '`RATE_LIMITED`. Too many attempts from this network.',
  })
  async accept(
    @Param('token', new ZodValidationPipe(tokenParam)) token: string,
    @Body(new ZodValidationPipe(acceptInviteBodySchema)) body: AcceptInviteBodyDto,
    @Req() req: Request,
  ): Promise<void> {
    await this.acceptInvite.accept({ token, ...body }, { ip: req.ip ?? null });
  }
}
