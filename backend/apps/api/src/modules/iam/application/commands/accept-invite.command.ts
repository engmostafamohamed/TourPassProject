import { Injectable } from '@nestjs/common';
import { DomainError, type Translated, translatedOf } from '@tourpass/shared';

import { hashPassword, SecretBox } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { assertPasswordAllowed } from '../../../customers/index.js';
import { hashInviteToken, inviteProblem } from '../../domain/invite.js';
import { checkTotp, newTotpSecret, totpUri } from '../../domain/totp.js';

/** What the acceptance page shows before anybody types anything. */
export interface OpenInvite {
  staffName: string;
  email: string;
  roleName: Translated;
  /** The secret to put in an authenticator, and the URI behind the QR code. */
  totpSecret: string;
  totpUri: string;
}

export interface AcceptInviteInput {
  token: string;
  password: string;
  /** The secret the page was shown, handed back so the code can be checked against it. */
  totpSecret: string;
  /** Six digits from the app, which is the proof the secret was really stored somewhere. */
  code: string;
}

/**
 * Setting a password and a second factor, which is what *"before first access"* means
 * (`UC-S20` criterion 2, `TP-72`).
 *
 * ## The code is required here, not offered
 *
 * The criterion says a password **and** 2FA, so this command does both or neither: the account
 * stays `invited` until a code from the app verifies against the secret. Letting somebody set a
 * password and switch 2FA on "later" is how later becomes never, and `UC-S01`'s whole first
 * criterion then rests on an account that has none.
 *
 * ## The secret is minted on the first GET and handed back on the POST
 *
 * It cannot be stored on the invite before the person opens it — then a stolen email alone
 * carries a working secret — and it cannot be minted on the POST either, because the person has
 * already scanned a QR by then. So the page is shown one, and sends it back with a code proving
 * it reached an app. A secret that never verifies is never stored.
 *
 * ## Every refusal is the same refusal
 *
 * A token that names nothing, one that has expired and one already spent all answer
 * `INVITE_INVALID`. Unlike `D54`'s reset code — where typing the right six digits proves you can
 * read the mailbox, so the reason is owed — an invite is one string, and whoever holds a finished
 * one learns only that it is finished.
 */
@Injectable()
export class AcceptInviteCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
    private readonly secrets: SecretBox,
  ) {}

  /** What the page needs before the form is drawn. Mints a secret; stores nothing. */
  async open(token: string): Promise<OpenInvite> {
    const invite = await this.find(token);
    const secret = newTotpSecret();

    return {
      staffName: invite.staff.name,
      email: invite.staff.email,
      roleName: translatedOf(invite.staff.role.name),
      totpSecret: secret,
      totpUri: totpUri({ email: invite.staff.email, secret }),
    };
  }

  async accept(input: AcceptInviteInput, context: { ip?: string | null }): Promise<{ staffId: string }> {
    const invite = await this.find(input.token);

    assertPasswordAllowed(input.password);

    // Checked before anything is written, and against the secret the page was given rather than
    // against a stored one: there is nothing stored yet, and that is the point.
    // `lastStep: null` because nothing has ever been signed in with this secret — it is being
    // set up in this very request, so there is no step to refuse a replay against yet.
    if (!checkTotp({ secret: input.totpSecret, code: input.code, lastStep: null }).ok) {
      throw new DomainError('TWO_FACTOR_INVALID', 'That code does not match the authenticator.');
    }

    const passwordHash = await hashPassword(input.password);
    const totpSecretEncrypted = this.secrets.encrypt(input.totpSecret);

    await this.prisma.$transaction(async (tx) => {
      // Spending the invite first, with `acceptedAt: null` in the filter, is what makes it
      // one-time under a race: the second of two simultaneous clicks updates no row and is
      // refused. A read-then-write would let both through.
      const spent = await tx.staffInvite.updateMany({
        where: { id: invite.id, acceptedAt: null },
        data: { acceptedAt: new Date() },
      });

      if (spent.count === 0) {
        throw new DomainError('INVITE_INVALID', 'That invitation cannot be used.');
      }

      await tx.staff.update({
        where: { id: invite.staffId },
        data: {
          passwordHash,
          totpSecretEncrypted,
          twoFactorOn: true,
          status: 'active',
          failedSignIns: 0,
        },
      });

      await this.audit.run(tx, {
        // The person themselves, not whoever invited them: they are the one who acted, and the
        // invite row already records who let them in.
        actor: { type: 'staff', id: invite.staffId },
        action: 'staff.accept-invite',
        entity: 'staff',
        entityId: invite.staffId,
        after: { status: 'active', twoFactorOn: true },
        ip: context.ip ?? null,
      });
    });

    return { staffId: invite.staffId };
  }

  /** The invite behind a token, or the one refusal. */
  private async find(token: string) {
    const invite = await this.prisma.staffInvite.findUnique({
      where: { tokenHash: hashInviteToken(token) },
      select: {
        id: true,
        staffId: true,
        expiresAt: true,
        acceptedAt: true,
        staff: { select: { name: true, email: true, status: true, role: { select: { name: true } } } },
      },
    });

    // No such token, a lapsed one, a spent one and an account that has since been disabled are
    // one answer. Anything else turns the link into a way of asking questions about the team.
    if (!invite || inviteProblem(invite) !== null || invite.staff.status !== 'invited') {
      throw new DomainError('INVITE_INVALID', 'That invitation cannot be used.');
    }

    return invite;
  }
}
