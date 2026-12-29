import { Injectable, Logger } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/config.service.js';
import { spendVerifyTime, verifyPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { normalizeEmail } from '../../../customers/index.js';
import {
  challengeExpiry,
  CHALLENGE_MINUTES,
  hashChallengeToken,
  newChallengeToken,
} from '../../domain/challenge.js';
import {
  afterFailedSignIn,
  afterSuccessfulSignIn,
  canSignIn,
  triesLeft,
  type StaffStatusName,
} from '../../domain/lockout.js';

/** Where the attempt came from, as the request saw it. Both are recorded, neither is trusted. */
export interface SignInContext {
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * What the password step answers.
 *
 * Two shapes rather than one with a nullable token, because the screen does two different things
 * with them and a `challengeToken` that is sometimes null is a field every caller has to remember
 * to check. `next` is what the page switches on.
 */
export type StartedSignIn =
  { next: 'verify'; challengeToken: string; minutesValid: number } | { next: 'done'; staffId: string };

/**
 * The first half of a staff sign-in: the email and the password, and **never a session**.
 *
 * `UC-S01` criterion 1 is *"a 6-digit authenticator code is required **before access**"*, so a
 * command that signed somebody in and then asked for the code has already given them the cookie.
 * The password therefore buys one thing: a challenge (`domain/challenge.ts`), which the second
 * request spends.
 *
 * ## One refusal, for every reason
 *
 * An unknown address, a wrong password, a locked account and a disabled one all answer the same
 * `SIGN_IN_INVALID`, and every branch spends an argon2 verification before it gets there — the
 * pattern `modules/customers`' own `SignInCommand` set and `TP-48` measured. Without it the form
 * is a way to ask *who works at TourPass*, which is both a list of names and, for a small company,
 * a list of who to try next.
 *
 * ## What it does not count
 *
 * A wrong **code** is not a wrong password. The challenge has its own ceiling
 * (`CHALLENGE_MAX_ATTEMPTS`), and mixing the two would mean somebody who already has the password
 * could lock the account out by guessing codes — which locks out the colleague rather than them.
 */
@Injectable()
export class StartStaffSignInCommand {
  private readonly logger = new Logger(StartStaffSignInCommand.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyCommand,
    private readonly audit: RecordAuditCommand,
    private readonly config: ConfigService,
  ) {}

  async run(
    credentials: { email: string; password: string },
    context: SignInContext = {},
  ): Promise<StartedSignIn> {
    const email = normalizeEmail(credentials.email);

    const staff = await this.prisma.staff.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        status: true,
        failedSignIns: true,
        twoFactorOn: true,
        totpSecretEncrypted: true,
      },
    });

    // No such address. Spend what the check would have cost, then refuse exactly as below.
    if (!staff) {
      await spendVerifyTime(credentials.password);
      throw invalid();
    }

    // Always, and before the status is looked at: an account that refused instantly would answer
    // a question nobody asked it. `verifyPassword` also returns false rather than throwing for
    // the seed's `'!'`, so a seeded staff member refuses instead of erroring.
    const correct = await verifyPassword(staff.passwordHash, credentials.password);

    if (!correct) {
      await this.recordFailure(staff, context);
      throw invalid();
    }

    // A right password on an account that may not sign in. Deliberately **not** counted: it is
    // not a failed guess, and counting it would keep re-deciding a lock that is already decided.
    if (!canSignIn(staff.status)) {
      await this.recordBlocked(staff, context);
      throw invalid();
    }

    if (staff.twoFactorOn) {
      // The flag is on and there is nothing to check against. Unreachable through anything this
      // product ships — enrolment writes the flag and the secret together — so it is a data fault
      // rather than a credential one, and it must not quietly become a password-only sign-in.
      if (staff.totpSecretEncrypted === null) {
        throw new Error(`Staff ${staff.id} has two-step sign-in on and no secret to check it against.`);
      }

      const challengeToken = await this.startChallenge(staff.id, context);

      return { next: 'verify', challengeToken, minutesValid: CHALLENGE_MINUTES };
    }

    await this.finishWithoutCode(staff.id, context);

    return { next: 'done', staffId: staff.id };
  }

  /**
   * A new challenge, and the end of any earlier one.
   *
   * Deleting first does two things at once: the table stays at one row per staff member with no
   * sweep and no queue to forget, and starting a new sign-in **invalidates the old challenge** —
   * so a token left behind on another device stops working the moment the real person tries
   * again, which is the behaviour anybody would expect of "sign in again".
   */
  private async startChallenge(staffId: string, context: SignInContext): Promise<string> {
    const token = newChallengeToken();

    await this.prisma.$transaction(async (tx) => {
      await tx.staffSignInChallenge.deleteMany({ where: { staffId } });
      await tx.staffSignInChallenge.create({
        data: {
          staffId,
          tokenHash: hashChallengeToken(token),
          expiresAt: challengeExpiry(),
          ip: context.ip ?? null,
          userAgent: context.userAgent ?? null,
        },
      });
    });

    return token;
  }

  /**
   * An account with no second factor, signed in on the password alone.
   *
   * Criterion 1 is conditional — *"given a staff member with 2FA enabled"* — and enrolment is its
   * own command (`enable-2fa.command.ts`) that nothing has built, so refusing here would leave the
   * admin portal reachable by nobody at all. The flag on the row is what decides, and turning it
   * on is `TP-72`'s screen.
   */
  private async finishWithoutCode(staffId: string, context: SignInContext): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.staff.update({ where: { id: staffId }, data: afterSuccessfulSignIn() });
      await this.audit.run(tx, {
        actor: { type: 'staff', id: staffId },
        action: 'staff.sign-in',
        entity: 'staff',
        entityId: staffId,
        after: { twoFactor: false },
        ip: context.ip ?? null,
      });
    });
  }

  /**
   * One wrong password: the count, the lock when it crosses, the owner's email, and the log —
   * all in one transaction, because a lock nobody was told about is criterion 2 unmet.
   */
  private async recordFailure(
    staff: { id: string; name: string; email: string; status: StaffStatusName; failedSignIns: number },
    context: SignInContext,
  ): Promise<void> {
    const next = afterFailedSignIn(staff.failedSignIns, staff.status);

    await this.prisma.$transaction(async (tx) => {
      await tx.staff.update({
        where: { id: staff.id },
        data: { failedSignIns: next.failedSignIns, status: next.status },
      });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: staff.id },
        action: next.justLocked ? 'staff.lock' : 'staff.sign-in-failed',
        entity: 'staff',
        entityId: staff.id,
        before: { status: staff.status, failedSignIns: staff.failedSignIns },
        after: { status: next.status, failedSignIns: next.failedSignIns },
        ip: context.ip ?? null,
      });

      if (!next.justLocked) return;

      await this.notify.run(
        tx,
        {
          recipient: { email: await this.ownerEmail(), locale: null },
          subject: { kind: 'staff', id: staff.id },
        },
        {
          template: 'staff_locked',
          payload: {
            staffName: staff.name,
            staffEmail: staff.email,
            failedAttempts: next.failedSignIns,
            ip: context.ip ?? null,
            // Built from configuration, never from the request: an email outlives the deploy
            // that sent it, and a host taken from a header is a host an attacker can choose.
            url: `${this.config.publicAdminUrl}/staff`,
          },
        },
      );
    });

    if (next.justLocked) {
      this.logger.warn(`Staff ${staff.id} locked after ${String(next.failedSignIns)} failed sign-ins`);
    } else {
      // The only place a remaining count is ever written down (`triesLeft`). Never answered to
      // the browser: it would measure for an attacker how close they are, and say the address is
      // real.
      this.logger.log(
        `Failed sign-in for staff ${staff.id}; ${String(triesLeft(next.failedSignIns))} tries left`,
      );
    }
  }

  /** A right password on a locked or disabled account. Worth a row; worth no email. */
  private async recordBlocked(
    staff: { id: string; status: StaffStatusName },
    context: SignInContext,
  ): Promise<void> {
    await this.audit.run(this.prisma, {
      actor: { type: 'staff', id: staff.id },
      action: 'staff.sign-in-blocked',
      entity: 'staff',
      entityId: staff.id,
      after: { status: staff.status },
      ip: context.ip ?? null,
    });
  }

  /**
   * Who hears about a lock.
   *
   * The owner, read from the role rather than from a configured address: the person who owns the
   * business is a row in this table, and an address in an environment variable would be one more
   * thing to keep in step with who actually works here. The oldest owner account, so a second one
   * added later does not change who the alert goes to.
   */
  private async ownerEmail(): Promise<string> {
    const owner = await this.prisma.staff.findFirst({
      where: { role: { code: 'owner' }, status: 'active' },
      select: { email: true },
      orderBy: { createdAt: 'asc' },
    });

    if (!owner) throw new Error('No active owner to alert that a staff account locked.');

    return owner.email;
  }
}

/**
 * One refusal, for all four reasons: unknown address, wrong password, a locked account and a
 * disabled one.
 *
 * A locked member who types the right password is told the same thing as a stranger. "Your
 * account is locked" is a sentence for the owner's reply, not for a form anybody can type an
 * address into — and it is also how an attacker learns the five attempts worked.
 */
const invalid = (): DomainError =>
  new DomainError('SIGN_IN_INVALID', 'That email and password do not match an account.');
