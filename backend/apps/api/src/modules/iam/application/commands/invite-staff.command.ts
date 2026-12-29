import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/config.service.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { normalizeEmail } from '../../../customers/index.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { hashInviteToken, INVITE_DAYS, inviteExpiry, newInviteToken } from '../../domain/invite.js';

export interface InviteStaffInput {
  email: string;
  name: string;
  roleId: string;
}

export interface InvitedStaff {
  staffId: string;
  email: string;
  expiresAt: Date;
}

/**
 * Asks somebody to join the team (`UC-S20` criterion 2, `TP-72`).
 *
 * The account exists from this moment — it holds a role, it is in the list, and the address is
 * taken — and it is `invited`, which `canSignIn` refuses. What the link buys is the right to set
 * a password and a second factor, which `AcceptInviteCommand` does; nothing here creates a
 * credential.
 *
 * ## No password is generated, and that is the prototype's one demo shortcut not ported
 *
 * `emCreate` makes a temporary password from the person's own name, email and phone
 * (`apTempFor`) and shows it once on screen. It is guessable by anybody who knows them, it
 * travels by whatever channel the owner happens to use, and `CLAUDE.md` lists exactly this under
 * *"do not copy the prototype's demo shortcuts"*. A one-time link to a form is the same number of
 * steps for the owner and leaks nothing.
 *
 * ## Everything happens in one transaction
 *
 * The staff row, the invite row, the audit row and the outbox message commit together (`D36`).
 * An invite email for an account that was rolled back is a link to nothing; an account with no
 * invite is somebody who can never get in and whose address is taken.
 */
@Injectable()
export class InviteStaffCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyCommand,
    private readonly audit: RecordAuditCommand,
    private readonly config: ConfigService,
  ) {}

  async run(input: InviteStaffInput, actor: { id: string; ip?: string | null }): Promise<InvitedStaff> {
    const email = normalizeEmail(input.email);
    const name = input.name.trim();
    const token = newInviteToken();
    const expiresAt = inviteExpiry();

    const role = await this.prisma.role.findUnique({
      where: { id: input.roleId },
      select: { id: true, code: true },
    });

    if (!role) {
      throw new DomainError(
        'VALIDATION_FAILED',
        'That role does not exist.',
        fieldProblem('roleId', 'unknown_role', 'That role does not exist.'),
      );
    }

    // The address is unique, and a second invite to somebody who already works here is a mistake
    // worth naming rather than a second account. `EMAIL_TAKEN` is the code the customer register
    // already uses for the same fact.
    const existing = await this.prisma.staff.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new DomainError('EMAIL_TAKEN', 'Somebody with that address is already on the team.');

    return this.prisma.$transaction(async (tx) => {
      const staff = await tx.staff.create({
        data: {
          email,
          name,
          roleId: role.id,
          // Not a hash of anything: argon2 produces nothing that looks like this, so no password
          // can ever match it. The same marker the seed writes for a customer who has not set one.
          passwordHash: '!',
          status: 'invited',
        },
        select: { id: true },
      });

      await tx.staffInvite.create({
        data: {
          staffId: staff.id,
          tokenHash: hashInviteToken(token),
          invitedById: actor.id,
          expiresAt,
        },
      });

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'staff.invite',
        entity: 'staff',
        entityId: staff.id,
        after: { email, name, roleCode: role.code, expiresAt: expiresAt.toISOString() },
        ip: actor.ip ?? null,
      });

      await this.notify.run(
        tx,
        // An invited person has no language of their own yet — there is no row for them to have
        // set one on. English, and the acceptance page is in both.
        { recipient: { email, locale: 'en' }, subject: { kind: 'staff', id: staff.id } },
        {
          template: 'staff_invite',
          payload: {
            staffName: name,
            url: `${this.config.publicAdminUrl}/invite/${token}`,
            days: INVITE_DAYS,
          },
        },
      );

      return { staffId: staff.id, email, expiresAt };
    });
  }
}
