import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res } from '@nestjs/common';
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
  SignInCommand,
} from '../../../modules/customers/index.js';
import { CustomerId, RequireActor, SessionService } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { customerResponseSchema } from './dto/customer.response.dto.js';
import { registerBodySchema, type RegisterBodyDto } from './dto/register.body.dto.js';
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
  @ApiOperation({
    summary: 'Sign in with email and password',
    description:
      'Answers with the customer and sets the session cookie. **`SIGN_IN_INVALID` is the only ' +
      'refusal, for every reason** — unknown address, wrong password, an account with no ' +
      'password set yet, a blocked account — and it takes the same time to answer in each case. ' +
      'Telling the four apart would turn this form into a way of asking which email addresses ' +
      'have booked a trip to Egypt.',
  })
  @ApiBodyFrom(signInBodySchema)
  @ApiOkResponse({
    description: 'The account, and a session cookie. The same body as `GET /auth/me`.',
    schema: jsonSchema(customerResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: '`SIGN_IN_INVALID`. It never says which half was wrong.',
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

  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Sign out of this device',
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
    summary: 'The signed-in customer',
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
