import { Module } from '@nestjs/common';

import { SecretBox } from '../../platform/crypto/index.js';
import { AuditModule } from '../audit/index.js';
import { NotificationsModule } from '../notifications/index.js';
import { AcceptInviteCommand } from './application/commands/accept-invite.command.js';
import { CompleteStaffSignInCommand } from './application/commands/complete-staff-sign-in.command.js';
import { DisableStaffCommand } from './application/commands/disable-staff.command.js';
import { InviteStaffCommand } from './application/commands/invite-staff.command.js';
import { SetRolePermissionsCommand } from './application/commands/set-role-permissions.command.js';
import { StartStaffSignInCommand } from './application/commands/start-staff-sign-in.command.js';
import { UpdateStaffCommand } from './application/commands/update-staff.command.js';
import { ListRolesQuery } from './application/queries/list-roles.query.js';
import { ListStaffQuery } from './application/queries/list-staff.query.js';
import { MeQuery } from './application/queries/me.query.js';

/**
 * Identity and access: who works here, and the two steps of letting one of them in.
 *
 * It owns `staff`, `roles`, `permissions`, `role_permissions`, `staff_sign_in_challenges` and
 * `staff_invites`.
 * It does **not** own sessions: a session is a cookie and a row that `platform/auth` keeps for
 * all three portals (`D39`), so this module says *who* signed in and the portal starts the
 * session — exactly as `modules/customers` does.
 *
 * Two modules are imported, each for one call inside one transaction: `notifications`, so the
 * owner's alert is written in the same transaction as the lock it is about (`D36`), and `audit`,
 * so criterion 4's row is written in the same transaction as the sign-in it records (`TP-461`).
 *
 * `SecretBox` is provided here rather than by a module of its own because this is its only
 * consumer. The day a passport number is encrypted it moves into `platform/crypto` with a module
 * around it — no abstraction before its second use.
 */
@Module({
  imports: [NotificationsModule, AuditModule],
  providers: [
    StartStaffSignInCommand,
    CompleteStaffSignInCommand,
    AcceptInviteCommand,
    InviteStaffCommand,
    UpdateStaffCommand,
    DisableStaffCommand,
    SetRolePermissionsCommand,
    ListStaffQuery,
    ListRolesQuery,
    MeQuery,
    SecretBox,
  ],
  exports: [
    StartStaffSignInCommand,
    CompleteStaffSignInCommand,
    AcceptInviteCommand,
    InviteStaffCommand,
    UpdateStaffCommand,
    DisableStaffCommand,
    SetRolePermissionsCommand,
    ListStaffQuery,
    ListRolesQuery,
    MeQuery,
  ],
})
export class IamModule {}
