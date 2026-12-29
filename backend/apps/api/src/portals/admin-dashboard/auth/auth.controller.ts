import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it. An editor that "organises"
// them into `import type` leaves the application unable to start while tsc and ESLint stay green
// — `src/app.module.spec.ts` is the test that catches it.
import {
  CHALLENGE_MAX_ATTEMPTS,
  CHALLENGE_MINUTES,
  CompleteStaffSignInCommand,
  MAX_FAILED_SIGN_INS,
  MeQuery,
  StartStaffSignInCommand,
  TOTP_DIGITS,
} from '../../../modules/iam/index.js';
import { RequireActor, SessionService, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  IpRateLimitGuard,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { staffBody, staffResponseSchema } from './dto/staff.response.dto.js';
import { staffSignInBodySchema, type StaffSignInBodyDto } from './dto/sign-in.body.dto.js';
import {
  startedSignInBody,
  startedSignInResponseSchema,
  type StartedSignInResponseDto,
} from './dto/started-sign-in.response.dto.js';
import { twoFactorBodySchema, type TwoFactorBodyDto } from './dto/two-factor.body.dto.js';

/**
 * Coming into the back office: the password, the code, going out again, and who am I.
 *
 * **Two requests, because `UC-S01` criterion 1 says the code is required before access.** The
 * first answers a challenge and sets no cookie at all; only the second starts a session. A single
 * endpoint that signed somebody in and then asked for a code has already given them the cookie,
 * and whatever it did afterwards would be theatre.
 *
 * Everything decided here is decided elsewhere: the rules are `modules/iam`'s, the session row
 * and its cookie are `platform/auth`'s (`D39`). This controller turns a request into one call and
 * a `Set-Cookie`.
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly startSignIn: StartStaffSignInCommand,
    private readonly completeSignIn: CompleteStaffSignInCommand,
    private readonly me: MeQuery,
    private readonly sessions: SessionService,
  ) {}

  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  // The per-IP half of `D19`. The per-**account** half is `Staff.failedSignIns`, counted in the
  // command, because the address is in the body and the lock belongs to the account.
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Sign in: step one, the password',
    description:
      'Checks the email and the password and answers **a challenge, not a session** — which is ' +
      'what "a code is required before access" means. `SIGN_IN_INVALID` is the only refusal, for ' +
      'every reason: an unknown address, a wrong password, a locked account and a disabled one ' +
      'all answer it, and all take the same time. Telling them apart would turn this form into a ' +
      'way of asking who works at TourPass. After ' +
      String(MAX_FAILED_SIGN_INS) +
      ' wrong passwords the account is **locked** until somebody clears it and the owner is ' +
      'emailed — not a timed cool-off, because the back office is where the money and the ' +
      'passport numbers are. An account with no second factor answers `next: "done"` and is ' +
      'signed in by this request.',
  })
  @ApiBodyFrom(staffSignInBodySchema)
  @ApiOkResponse({
    description: 'A challenge to spend on step two, or a session when there is no second factor.',
    schema: jsonSchema(startedSignInResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: '`SIGN_IN_INVALID`. It never says which part was wrong, or whether the account exists.',
    tooManyRequests: '`RATE_LIMITED`. Too many attempts from this network. `Retry-After` says how long.',
  })
  async signInWithPassword(
    @Body(new ZodValidationPipe(staffSignInBodySchema)) body: StaffSignInBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StartedSignInResponseDto> {
    const started = await this.startSignIn.run(body, contextOf(req));

    if (started.next === 'done') await this.start(req, res, started.staffId);

    return startedSignInBody(started);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  // Rate-limited for a different reason from the sign-in: six digits are a million possibilities,
  // and the challenge's own ceiling of five costs an attacker only one extra password step. This
  // is what makes grinding through challenges expensive as well.
  @UseGuards(IpRateLimitGuard)
  @ApiOperation({
    summary: 'Sign in: step two, the code',
    description:
      'Spends the challenge and the ' +
      String(TOTP_DIGITS) +
      ' digits, and sets the session cookie. **Two refusals, because the form does two different ' +
      'things with them.** `TWO_FACTOR_INVALID` means the digits were wrong — stay on the code ' +
      'field. `TWO_FACTOR_EXPIRED` means there is no usable challenge — go back to the password, ' +
      'because no code typed now can work. The second covers an expired challenge, one already ' +
      'used, one that has had its ' +
      String(CHALLENGE_MAX_ATTEMPTS) +
      ' wrong codes, and a token that names nothing, without saying which: whoever holds a stolen ' +
      'token learns only that it is finished. A challenge lasts ' +
      String(CHALLENGE_MINUTES) +
      ' minutes, and the same code cannot be used twice even inside its own thirty seconds.',
  })
  @ApiBodyFrom(twoFactorBodySchema)
  @ApiOkResponse({
    description: 'The staff member, and a session cookie. The same body as `GET /auth/me`.',
    schema: jsonSchema(staffResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized:
      '`TWO_FACTOR_INVALID`: the code did not match. The challenge is still good for another try.',
    conflict: '`TWO_FACTOR_EXPIRED`: nothing left to type a code against. Start again from the password.',
    tooManyRequests: '`RATE_LIMITED`. Too many attempts from this network.',
  })
  async verifyCode(
    @Body(new ZodValidationPipe(twoFactorBodySchema)) body: TwoFactorBodyDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const staff = await this.completeSignIn.run(body, contextOf(req));

    await this.start(req, res, staff.id);

    return staffBody(await this.me.run(staff.id));
  }

  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Sign out',
    description:
      'Revokes this session and clears the cookie. Succeeds whether or not there was a session ' +
      'to end: a page that has already lost its cookie still needs this to finish.',
  })
  @ApiNoContentResponse({ description: 'Signed out. The cookie is cleared.' })
  @ApiProblemResponses()
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.sessions.end(req, res, 'staff');
  }

  @Get('me')
  @RequireActor('staff')
  @ApiOperation({
    summary: 'Get the signed-in staff member',
    description:
      'Who this cookie belongs to, and **what their role lets them open** — which is what the ' +
      "dashboard's menu is drawn from (criterion 3). The cookie is `httpOnly`, so this is the " +
      'only way a page can find out. 401 when there is no session, when it has expired, when it ' +
      'has been revoked, or when the account has since been disabled.',
  })
  @ApiOkResponse({
    description: 'The account this session belongs to, with its section levels.',
    schema: jsonSchema(staffResponseSchema),
  })
  @ApiProblemResponses({ unauthorized: 'No session, or one that has expired or been revoked.' })
  async whoAmI(@StaffId() staffId: string) {
    return staffBody(await this.me.run(staffId));
  }

  /**
   * One place that starts a staff session, so both ways in record the same context against the
   * row — which is what `UC-S23` reads to say where somebody signed in from.
   */
  private async start(req: Request, res: Response, staffId: string): Promise<void> {
    await this.sessions.start(res, 'staff', staffId, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}

/** Where the attempt came from, as Express reports it behind the configured proxy hops (`TP-85`). */
const contextOf = (req: Request): { ip: string | null; userAgent: string | null } => ({
  ip: req.ip ?? null,
  userAgent: req.headers['user-agent'] ?? null,
});
