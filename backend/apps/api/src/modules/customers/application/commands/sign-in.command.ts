import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { spendVerifyTime, verifyPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normalizeEmail } from '../../domain/email.js';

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
 */
@Injectable()
export class SignInCommand {
  constructor(private readonly prisma: PrismaService) {}

  async run(credentials: Credentials): Promise<SignedInCustomer> {
    const email = normalizeEmail(credentials.email);

    const customer = await this.prisma.customer.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true },
    });

    // No such address. Spend what the check would have cost, then refuse exactly as below.
    if (!customer) {
      await spendVerifyTime(credentials.password);
      throw invalid();
    }

    // Always, before the status is looked at: a blocked account that refused instantly would
    // answer a question nobody asked it. `verifyPassword` is also what returns false rather
    // than throwing for the seed's `'!'`, so a seeded account refuses instead of erroring.
    const correct = await verifyPassword(customer.passwordHash, credentials.password);

    if (!correct || customer.status !== 'active') throw invalid();

    return { id: customer.id };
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
