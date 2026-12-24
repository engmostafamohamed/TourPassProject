import { Module } from '@nestjs/common';

import { NotificationsModule } from '../notifications/index.js';
import { CreateAccountCommand } from './application/commands/create-account.command.js';
import { RequestPasswordResetCommand } from './application/commands/request-password-reset.command.js';
import { ResetPasswordCommand } from './application/commands/reset-password.command.js';
import { SignInCommand } from './application/commands/sign-in.command.js';
import { FindCustomerByContactQuery } from './application/queries/find-by-contact.query.js';
import { MeQuery } from './application/queries/me.query.js';
import { SignInAttemptsService } from './application/sign-in-attempts.service.js';
import { ExpireSignInAttemptsJob } from './jobs/expire-sign-in-attempts.job.js';

/**
 * Customers: the `customers` table and every rule about the person behind a booking — their
 * account, their password, their passport and what they agreed to be contacted about.
 *
 * It imports one module: `notifications`, so a forgotten-password code can be written into the
 * outbox in the same transaction as the token it is for (`TP-425`). A customer has bookings, but
 * a booking belongs to the booking module and asks about a customer rather than the other way
 * round; two modules that call each other are a cycle, and `.dependency-cruiser.cjs` refuses it.
 *
 * Sessions are not here. A session is a cookie and a row that `platform/auth` owns for all three
 * portals (`D39`), so this module says *who* signed in and the portal starts the session.
 */
@Module({
  imports: [NotificationsModule],
  providers: [
    CreateAccountCommand,
    SignInCommand,
    RequestPasswordResetCommand,
    ResetPasswordCommand,
    MeQuery,
    FindCustomerByContactQuery,
    SignInAttemptsService,
    ExpireSignInAttemptsJob,
  ],
  // `SignInAttemptsService` is deliberately not exported. It is `SignInCommand`'s counter, and a
  // portal that could clear it could hand somebody back their five attempts (TP-93).
  exports: [
    CreateAccountCommand,
    SignInCommand,
    RequestPasswordResetCommand,
    ResetPasswordCommand,
    MeQuery,
    FindCustomerByContactQuery,
  ],
})
export class CustomersModule {}
