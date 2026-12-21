import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { spendVerifyTime, verifyPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normalizeEmail } from '../../domain/email.js';
// A value import, not `import type`: Nest resolves this from the constructor's emitted metadata
// (see `src/app.module.spec.ts`).
import { SignInAttemptsService } from '../sign-in-attempts.service.js';

export interface Credentials {
  email: string;
  password: string;
}

/** Who was signed in. The caller starts the session; this only says whose it would be. */
export interface SignedInCustomer {
  id: string;
}

/**
 * Checking an email and a password (`UC-B09`, `D38`).
 *
 * The whole point of the code below is that **it answers the same way, and takes the same time,
 * for an address with no account as for the wrong password on a real one.** Every branch ends in
 * the same `SIGN_IN_INVALID`, and every branch does an argon2 verification before it gets there.
 *
 * Without that, the sign-in form is a way to ask "does nour@example.com have an account here?"
 * — the answer being either a 20ms refusal or a 60ms one. That is personal data under Law 151
 * of 2020, and on a tour-booking site it is also "did this person travel to Egypt".
 *
 * The session is not started here, for the same reason `CreateAccountCommand` does not start one:
 * a cookie belongs to the HTTP layer.
 *
 * `TP-93` added the counting, and it is in this command rather than in a guard on the route for
 * one reason: **the thing being counted is a wrong answer, which only this code knows about.** A
 * guard sees a request arrive and a status go back, and a 401 from here is the same 401 as a
 * missing session.
 */
@Injectable()
export class SignInCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attempts: SignInAttemptsService,
  ) {}

  async run(credentials: Credentials): Promise<SignedInCustomer> {
    const email = normalizeEmail(credentials.email);

    // Before anything is looked up, and for any address at all. Counting only addresses that
    // have an account would make the 429 itself the answer to "does this address have an
    // account here" — the question the equal-time refusal below exists to refuse.
    await this.attempts.guard(email);

    const customer = await this.prisma.customer.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true },
    });

    // No such address. Spend what the check would have cost, then refuse exactly as below.
    if (!customer) {
      await spendVerifyTime(credentials.password);
      return this.refuse(email);
    }

    // Always, before the status is looked at: a blocked account that refused instantly would
    // answer a question nobody asked it. `verifyPassword` is also what returns false rather
    // than throwing for the seed's `'!'`, so a seeded account refuses instead of erroring.
    const correct = await verifyPassword(customer.passwordHash, credentials.password);

    if (!correct || customer.status !== 'active') return this.refuse(email);

    // `D19`: the counter is cleared the moment a sign-in succeeds, so four mistakes followed by
    // the right password leave nothing behind.
    await this.attempts.clear(email);

    return { id: customer.id };
  }

  /**
   * The one way out for all four reasons, which is also the only place a failure is counted.
   *
   * Typed `Promise<never>`, so a caller has to `return` it and cannot forget the `throw` — the
   * shape that stopped the three refusal branches from each needing their own `recordFailure`
   * line to keep in step.
   */
  private async refuse(email: string): Promise<never> {
    await this.attempts.recordFailure(email);
    throw invalid();
  }
}

/**
 * One refusal, for all four reasons: unknown address, wrong password, no password set yet, and
 * a blocked account.
 *
 * A blocked customer who types the right password is told the same thing as a stranger, and
 * that is deliberate — "your account is blocked" is a sentence for a support reply, not for a
 * form that anyone can type an address into.
 */
const invalid = (): DomainError =>
  new DomainError('SIGN_IN_INVALID', 'That email and password do not match an account.');
