import { Module } from '@nestjs/common';

import { AuditModule } from '../../modules/audit/index.js';
import { IamModule } from '../../modules/iam/index.js';
import { RateLimitModule } from '../../platform/http/index.js';
import { AuditLogController } from './audit-log/audit-log.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { InviteController } from './auth/invite.controller.js';
import { RolesController } from './team/roles.controller.js';
import { StaffController } from './team/staff.controller.js';

/**
 * The back office's HTTP surface, under `/api/v1/admin`.
 *
 * **The fourth portal**, and the first one where every route beyond signing in checks a
 * permission. It imports only the domain modules it uses, so what the admin can reach is one
 * list rather than something inherited: today that is `iam` and `audit`, and each screen `TP-55`
 * onward brings its own module with it.
 *
 * **`InviteController` is the one route here that nobody is signed in for.** Accepting an
 * invitation finishes a staff account, so it belongs to this portal; the person doing it has no
 * session, so it sits outside the permission guard, the way `/auth/password-reset` does in the
 * client dashboard. Its token is what stands in for a cookie.
 *
 * `AuditInterceptor` is **not applied here yet**, and that is deliberate. `TP-461` built it and
 * left it unapplied because registering it globally would record the website's and the client
 * dashboard's bodies — a booking, a password reset, a waitlist entry — which is not what *"every
 * admin write"* means. This portal has no write to record: signing in records its own row inside
 * the transaction that does it, which is the only way to get one that cannot disagree with the
 * thing it describes. The interceptor goes on the controllers that save something, and the four
 * writes `TP-72` adds record their own rows **inside the transaction that does the work** for
 * exactly that reason: an audit row for a change that was rolled back is a log of something
 * that never happened, which an interceptor outside the handler cannot avoid.
 */
@Module({
  imports: [AuditModule, IamModule, RateLimitModule],
  controllers: [AuthController, InviteController, StaffController, RolesController, AuditLogController],
})
export class AdminDashboardModule {}
