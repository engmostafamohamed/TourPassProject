import { Injectable, Logger } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { SecretBox } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { challengeProblem, hashChallengeToken } from '../../domain/challenge.js';
import { afterSuccessfulSignIn, canSignIn } from '../../domain/lockout.js';
import { checkTotp } from '../../domain/totp.js';
import type { SignInContext } from './start-staff-sign-in.command.js';

export interface SecondFactor {
  /** The token `StartStaffSignInCommand` answered with. Never stored by the browser beyond this. */
  challengeToken: string;
  /** Six digits from the authenticator app. */
  code: string;
}

/** Who was signed in. The caller starts the session; this only says whose it would be. */
export interface VerifiedStaff {
  id: string;
}

/**
 * The second half of a staff sign-in: the challenge and the six digits (`UC-S01` criterion 1).
 *
 * ## Two refusals, and the difference is what the screen does next
 *
 * `TWO_FACTOR_INVALID` means *the digits were wrong* — stay on the code field and try again.
 * `TWO_FACTOR_EXPIRED` means *there is no usable challenge* — go back to the password, because
 * no code typed now can work. A single refusal would leave the page asking for a seventh code
 * against a challenge that has been spent, which is a dead end nobody can get out of.
 *
 * **Neither says which of the three ways a challenge ends it was** (expired, used, or five wrong
 * codes). Somebody holding a stolen token learns only that it is finished, which they would learn
 * from trying anyway.
 *
 * ## The code cannot be used twice
 *
 * A TOTP code is valid for thirty seconds and the window forgives a step either way, so the same
 * six digits are good for over a minute — long enough to be read over a shoulder, or left in a
 * screenshot of the authenticator app. `Staff.lastTotpStep` records the newest step that has
 * signed in and anything at or below it is refused, which is the one defence a time-based code
 * does not have on its own.
 */
@Injectable()
export class CompleteStaffSignInCommand {
  private readonly logger = new Logger(CompleteStaffSignInCommand.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly secrets: SecretBox,
    private readonly audit: RecordAuditCommand,
  ) {}

  async run(input: SecondFactor, context: SignInContext = {}): Promise<VerifiedStaff> {
    const now = new Date();

    const challenge = await this.prisma.staffSignInChallenge.findUnique({
      where: { tokenHash: hashChallengeToken(input.challengeToken) },
      select: {
        id: true,
        attempts: true,
        expiresAt: true,
        usedAt: true,
        staff: {
          select: {
            id: true,
            status: true,
            twoFactorOn: true,
            totpSecretEncrypted: true,
            lastTotpStep: true,
          },
        },
      },
    });

    // No such challenge: forged, from an older build, or deleted because this person started
    // signing in again somewhere else. All three mean "start from the password".
    if (!challenge) throw expired();

    const problem = challengeProblem(challenge, now);
    if (problem !== null) {
      this.logger.log(`Challenge ${challenge.id} refused: ${problem}`);
      throw expired();
    }

    // The account can have been locked or disabled in the five minutes since the password step.
    if (!canSignIn(challenge.staff.status)) throw expired();

    const secret = challenge.staff.totpSecretEncrypted;
    if (!challenge.staff.twoFactorOn || secret === null) {
      // Two-step was switched off between the two requests. Signing them in here would use a
      // challenge as a credential of its own, which it is not.
      throw expired();
    }

    const check = checkTotp({
      secret: this.secrets.decrypt(secret),
      code: input.code,
      lastStep: challenge.staff.lastTotpStep,
      now,
    });

    if (!check.ok) {
      await this.countWrongCode(challenge.id, challenge.attempts, challenge.staff.id, check.problem, context);
      throw invalid();
    }

    await this.prisma.$transaction(async (tx) => {
      // Spent, not deleted: `usedAt` is what makes a replay of the whole request fail, and the
      // row is cleared by the next sign-in rather than by a sweep (`StartStaffSignInCommand`).
      await tx.staffSignInChallenge.update({ where: { id: challenge.id }, data: { usedAt: now } });
      await tx.staff.update({
        where: { id: challenge.staff.id },
        data: { ...afterSuccessfulSignIn(now), lastTotpStep: check.step },
      });
      await this.audit.run(tx, {
        actor: { type: 'staff', id: challenge.staff.id },
        action: 'staff.sign-in',
        entity: 'staff',
        entityId: challenge.staff.id,
        after: { twoFactor: true },
        ip: context.ip ?? null,
      });
    });

    return { id: challenge.staff.id };
  }

  /**
   * One wrong code: counted against the challenge and written down, and **not** against the
   * account's five wrong passwords.
   *
   * Mixing the two would mean somebody who already has the password could lock the account by
   * guessing codes — which locks out the colleague rather than them, and sends the owner an alert
   * that names the wrong problem. The challenge's own ceiling is what stops the guessing.
   */
  private async countWrongCode(
    challengeId: string,
    attempts: number,
    staffId: string,
    problem: string,
    context: SignInContext,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.staffSignInChallenge.update({
        where: { id: challengeId },
        data: { attempts: attempts + 1 },
      });
      await this.audit.run(tx, {
        actor: { type: 'staff', id: staffId },
        action: 'staff.two-factor-failed',
        entity: 'staff',
        entityId: staffId,
        after: { problem, attempts: attempts + 1 },
        ip: context.ip ?? null,
      });
    });
  }
}

/** The digits did not match. The challenge is still good for another try, until its fifth. */
const invalid = (): DomainError =>
  new DomainError('TWO_FACTOR_INVALID', 'That code is not right. Check your authenticator app.');

/**
 * There is nothing left to type a code against: expired, already used, out of attempts, unknown,
 * or an account that stopped being able to sign in since the password step. One answer for all
 * of them, and the only useful instruction is in the message.
 */
const expired = (): DomainError =>
  new DomainError('TWO_FACTOR_EXPIRED', 'This sign-in has expired. Enter your password again.');
