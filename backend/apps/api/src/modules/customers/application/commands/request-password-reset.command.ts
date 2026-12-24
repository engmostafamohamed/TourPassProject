import { Injectable } from '@nestjs/common';

import { ConfigService } from '../../../../platform/config/config.service.js';
import { hashPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../../platform/logger/pino.logger.js';
// A value import, not `import type`: Nest resolves this from the constructor's emitted metadata
// (see `src/app.module.spec.ts`).
import { NotifyCommand } from '../../../notifications/index.js';
import { normalizeEmail } from '../../domain/email.js';
import {
  RESET_CODES_PER_WINDOW,
  RESET_CODE_MINUTES,
  newResetCode,
  resetCodeExpiry,
  resetWindowStart,
} from '../../domain/reset-code.js';

/**
 * Asking for a code (`UC-B16`'s first two criteria).
 *
 * **It returns nothing, and that is the feature.** An unknown address, a blocked account, an
 * account with no password yet and a customer who has already been sent three codes all get the
 * identical answer, because any difference at all turns this form into a way of asking *"has
 * nour@example.com booked a trip to Egypt?"* — personal data under Law 151 of 2020, and the same
 * question `SignInCommand` spends an argon2 verification to refuse.
 *
 * So the four things that can stop a code being sent are each **silent**:
 *
 * | | Why nothing is said |
 * |---|---|
 * | No such address | The oracle this whole shape exists to close |
 * | The account is blocked | "Your account is blocked" is a sentence for a support reply, not a form |
 * | Three codes already sent inside the window | A visible refusal would be the oracle again, for any address somebody has pointed this at |
 * | No password set yet (`D38`'s `'!'`) | A reset is exactly how such an account gets one, so this is not a stop at all |
 *
 * The last row is worth stating: the seed writes `passwordHash = '!'` for all 25 of its
 * customers and `D38` only gives a password to somebody who books, so an account with no
 * password is ordinary. Refusing it would lock out the people most likely to need this.
 */
@Injectable()
export class RequestPasswordResetCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyCommand,
    private readonly config: ConfigService,
    private readonly logger: PinoLogger,
  ) {}

  async run(rawEmail: string, now: Date = new Date()): Promise<void> {
    const email = normalizeEmail(rawEmail);

    const customer = await this.prisma.customer.findUnique({
      where: { email },
      select: { id: true, status: true, locale: true },
    });

    if (!customer || customer.status !== 'active') return;

    const recent = await this.prisma.loginToken.count({
      where: { customerId: customer.id, channel: 'email_code', createdAt: { gt: resetWindowStart(now) } },
    });

    if (recent >= RESET_CODES_PER_WINDOW) {
      // Not an error and not a refusal the caller can see. Said once in the log, without the
      // address: a log line is copied into chat messages and issue trackers, and this one is
      // about somebody who may be being mail-bombed.
      this.logger.log(
        `A customer has asked for ${String(recent)} reset codes inside the window`,
        'Customers',
      );
      return;
    }

    const code = newResetCode();
    const tokenHash = await hashPassword(code);

    await this.prisma.$transaction(async (tx) => {
      // Only the newest code works. Marking the others used rather than deleting them keeps the
      // fact that they were asked for, which is what `recent` above counts.
      await tx.loginToken.updateMany({
        where: { customerId: customer.id, channel: 'email_code', usedAt: null },
        data: { usedAt: now },
      });

      await tx.loginToken.create({
        data: {
          customerId: customer.id,
          tokenHash,
          channel: 'email_code',
          expiresAt: resetCodeExpiry(now),
        },
      });

      // Inside the transaction, like every other message this product sends (`D36`, `D53`): a
      // code emailed for a token that was then rolled back is a code that will never work.
      await this.notify.run(
        tx,
        { recipient: { email, locale: customer.locale }, subject: { kind: 'customer', id: customer.id } },
        {
          template: 'password_reset_code',
          payload: {
            code,
            minutesValid: RESET_CODE_MINUTES,
            url: `${this.config.publicAppUrl}/reset-password`,
          },
        },
      );
    });
  }
}
