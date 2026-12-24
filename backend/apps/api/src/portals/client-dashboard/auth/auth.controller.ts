import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it. An editor that "organises"
// them into `import type` leaves the application unable to start while tsc and ESLint stay green
// — see `src/app.module.spec.ts`, which is the test that catches it.
import {
  CreateAccountCommand,
  type CustomerProfile,
  MeQuery,
  RESET_CODES_PER_WINDOW,
  RESET_CODE_LENGTH,
  RESET_CODE_MAX_ATTEMPTS,
  RESET_CODE_MINUTES,
  RequestPasswordResetCommand,
  ResetPasswordCommand,
  SIGN_IN_LIMITS,
  SignInCommand,
} from '../../../modules/customers/index.js';
import { CustomerId, RequireActor, SessionService } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  IpRateLimitGuard,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { customerResponseSchema } from './dto/customer.response.dto.js';
import { registerBodySchema, type RegisterBodyDto } from './dto/register.body.dto.js';
import {
  requestPasswordResetBodySchema,
  type RequestPasswordResetBodyDto,
} from './dto/request-password-reset.body.dto.js';
import { resetPasswordBodySchema, type ResetPasswordBodyDto } from './dto/reset-password.body.dto.js';
import { signInBodySchema, type SignInBodyDto } from './dto/sign-in.body.dto.js';

/**
 * Coming in and going out: register, sign in, sign out, and who am I.
 *
 * The controller's whole job is the cookie. The rules — is this password long enough, does this
 * address already have an account, do these credentials match — belong to `modules/customers`,
 * and the session row and the cookie that names it belong to `platform/auth` (`D39`). Nothing
 * here decides anything; it turns an HTTP request into one call and a `Set-Cookie`.
 *
 * All three writing endpoints answer with the customer, not with a token. There is no token to
 * answer with: a session is a row in PostgreSQL and the cookie holding its name is `httpOnly`,
 * so the page could not read a token if we sent one (`D13`).
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly createAccount: CreateAccountCommand,
    private readonly signIn: SignInCommand,
    private readonly requestReset: RequestPasswordResetCommand,
    private readonly resetPassword: ResetPasswordCommand,
    private readonly me: MeQuery,
    private readonly sessions: SessionService,
  ) {}

  /**
   * `D38` puts account creation at the end of booking, and this is the endpoint that step calls.
   * It is reachable on its own as well, which is what makes an account exist at all before the
   * booking flow is built (`TP-41`) — the rules are the same either way, because they are the
   * command's and not this method's.
   */
  @Post('register')
  @ApiOperation({
    summary: 'Create an account',
    description:
      'Creates the customer and signs them in, so the page that called this does not have to ' +
      'sign in afterwards. The password must be at least 8 characters (D38). The WhatsApp ' +
      'consent starts false and, when given, is stored with the time and the screen that asked ' +
      '(Law 151 of 2020). 409 when the email or the phone number is already on an account — the ' +
      'client sends them to sign in rather than retrying.',
  })
  @ApiBodyFrom(registerBodySchema)
  @ApiCreatedResponse({
    description: 'The account, and a session cookie. The same body as `GET /auth/me`.',
    schema: jsonSchema(customerResponseSchema),
  })
  @ApiProblemResponses({
    conflict: '`EMAIL_TAKEN` or `PHONE_TAKEN`: that address or number already has an account.',
  })
  async register(
    @Body(new ZodValidationPipe(registerBodySchema)) body: RegisterBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CustomerProfile> {
    const customer = await this.createAccount.run({
      ...body,
      consentSource: 'client-dashboard/register',
    });

    await this.startSession(req, res, customer.id);
    return this.me.run(customer.id);
  }

  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  // The per-IP half of `D19`, which this process enforces only because nothing is in front of it
  // locally or in CI — in production it is Cloudflare's, at the edge. The per-**address** half is
  // inside `SignInCommand`, counted in PostgreSQL, because the address is in the body.
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Sign in',
    description:
      'Answers with the customer and sets the session cookie. **`SIGN_IN_INVALID` is the only ' +
      'refusal, for every reason** — unknown address, wrong password, an account with no ' +
      'password set yet, a blocked account — and it takes the same time to answer in each case. ' +
      'Telling the four apart would turn this form into a way of asking which email addresses ' +
      'have booked a trip to Egypt. After ' +
      String(SIGN_IN_LIMITS.maxFailures) +
      ' failed attempts within ' +
      String(SIGN_IN_LIMITS.windowMinutes) +
      ' minutes the address is refused for the same ' +
      String(SIGN_IN_LIMITS.windowMinutes) +
      ' minutes with `RATE_LIMITED` and a `Retry-After` header (D19); the count is cleared the ' +
      'moment a sign-in succeeds, and an address with no account is counted exactly like one ' +
      'with, so the 429 says nothing either.',
  })
  @ApiBodyFrom(signInBodySchema)
  @ApiOkResponse({
    description: 'The account, and a session cookie. The same body as `GET /auth/me`.',
    schema: jsonSchema(customerResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: '`SIGN_IN_INVALID`. It never says which half was wrong.',
    tooManyRequests:
      '`RATE_LIMITED`. Too many failed attempts for this address, or from this network. ' +
      '`Retry-After` and `details.retryAfterSeconds` both say how long.',
  })
  async signInWithPassword(
    @Body(new ZodValidationPipe(signInBodySchema)) body: SignInBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CustomerProfile> {
    const customer = await this.signIn.run(body);

    await this.startSession(req, res, customer.id);
    return this.me.run(customer.id);
  }

  /**
   * `UC-B16`, first half. **It always answers 204**, and the reasons it might not have sent
   * anything are listed in the description rather than in the status, because every one of them
   * is the answer to a question this form must refuse: *does this address have an account here?*
   */
  @Post('password-reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  // The per-IP half of `D19`. This endpoint takes an address and sends it an email, so without a
  // limit it is a way of posting mail to a stranger from our domain. The per-**customer** cap is
  // inside the command, enforced in silence for the reason above.
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Ask for a password reset code',
    description:
      'Sends a ' +
      String(RESET_CODE_LENGTH) +
      '-digit code to the address, valid for ' +
      String(RESET_CODE_MINUTES) +
      ' minutes, of which only the hash is stored. **204 whatever happens** — an address with no ' +
      'account, a blocked account and a customer who has already been sent ' +
      String(RESET_CODES_PER_WINDOW) +
      ' codes inside the window all answer exactly this, because any difference would turn the ' +
      'form into a way of asking which email addresses have booked a trip to Egypt (Law 151 of ' +
      '2020). Making a code stops every earlier one working, so only the newest is live. 429 ' +
      'when too many requests come from one network, which is the one refusal that says nothing ' +
      'about the address.',
  })
  @ApiBodyFrom(requestPasswordResetBodySchema)
  @ApiNoContentResponse({
    description: 'Taken. If that address has an active account, a code is on its way to it.',
  })
  @ApiProblemResponses({
    tooManyRequests: '`RATE_LIMITED`. Too many requests from this network. `Retry-After` says how long.',
  })
  async askForResetCode(
    @Body(new ZodValidationPipe(requestPasswordResetBodySchema)) body: RequestPasswordResetBodyDto,
  ): Promise<void> {
    await this.requestReset.run(body.email);
  }

  /**
   * `UC-B16`, second half: the code is spent, the password is changed, and **every session this
   * customer has is revoked** — which is the point of the story, since somebody resetting a
   * password often believes another person has it.
   *
   * It does not sign them in. The page sends them to the form, where the new password works.
   */
  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Set a new password with a reset code',
    description:
      'Changes the password and **revokes every session on every device**, including this one — ' +
      'a reset that left another browser signed in would be theatre. It does not start a ' +
      'session: sign in afterwards with the new password. `RESET_CODE_INVALID` is the only ' +
      'refusal, for an unknown address, an address that never asked, and a wrong code alike, ' +
      'with no `details` at all. A code that is **right** but too late answers the same status ' +
      'with `details.fields[0].reason` naming it — `expired`, `already_used` or ' +
      '`too_many_attempts` — because by then the caller has proved they can read the email. ' +
      'After ' +
      String(RESET_CODE_MAX_ATTEMPTS) +
      ' wrong codes the token is spent and a new one has to be asked for.',
  })
  @ApiBodyFrom(resetPasswordBodySchema)
  @ApiNoContentResponse({ description: 'The password is changed and every session is revoked.' })
  @ApiProblemResponses({
    unauthorized:
      '`RESET_CODE_INVALID`. Bare for anything that is not a right code — an unknown address, ' +
      'an address that never asked, a wrong code. With `details.fields` naming the reason only ' +
      'when the code was right and can no longer be spent.',
    tooManyRequests: '`RATE_LIMITED`. Too many requests from this network.',
  })
  async setNewPassword(
    @Body(new ZodValidationPipe(resetPasswordBodySchema)) body: ResetPasswordBodyDto,
  ): Promise<void> {
    await this.resetPassword.run(body);
  }

  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Sign out',
    description:
      'Revokes this session and clears the cookie. Succeeds whether or not there was a session ' +
      'to end: a page that has already lost its cookie still needs this to finish, and "you ' +
      'were not signed in" is not a problem anyone can act on.',
  })
  @ApiNoContentResponse({ description: 'Signed out. The cookie is cleared.' })
  @ApiProblemResponses()
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.sessions.end(req, res, 'customer');
  }

  @Get('me')
  @RequireActor('customer')
  @ApiOperation({
    summary: 'Get the signed-in customer',
    description:
      'Who this cookie belongs to. The cookie is `httpOnly`, so this is the only way a page can ' +
      'find out. 401 when there is no session, when it has expired, or when it has been revoked.',
  })
  @ApiOkResponse({
    description: 'The account this session belongs to.',
    schema: jsonSchema(customerResponseSchema),
  })
  @ApiProblemResponses({ unauthorized: 'No session, or one that has expired or been revoked.' })
  async whoAmI(@CustomerId() customerId: string): Promise<CustomerProfile> {
    return this.me.run(customerId);
  }

  /**
   * One place that starts a customer session, so registering and signing in cannot end up with
   * different cookies or different context recorded against the row.
   */
  private async startSession(req: Request, res: Response, customerId: string): Promise<void> {
    await this.sessions.start(res, 'customer', customerId, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
