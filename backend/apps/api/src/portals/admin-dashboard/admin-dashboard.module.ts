import { Module } from '@nestjs/common';

import { IamModule } from '../../modules/iam/index.js';
import { RateLimitModule } from '../../platform/http/index.js';
import { AuthController } from './auth/auth.controller.js';

/**
 * The back office's HTTP surface, under `/api/v1/admin`.
 *
 * **The fourth portal**, and the first one where every route beyond signing in checks a
 * permission. It imports only the domain modules it uses, so what the admin can reach is one
 * list rather than something inherited: today that is `iam`, and each screen `TP-55` onward adds
 * brings its own module with it.
 *
 * `AuditInterceptor` is **not applied here yet**, and that is deliberate. `TP-461` built it and
 * left it unapplied because registering it globally would record the website's and the client
 * dashboard's bodies — a booking, a password reset, a waitlist entry — which is not what *"every
 * admin write"* means. This portal has no write to record: signing in records its own row inside
 * the transaction that does it, which is the only way to get one that cannot disagree with the
 * thing it describes. The interceptor goes on the controllers that save something, which is
 * `TP-55`.
 */
@Module({
  imports: [IamModule, RateLimitModule],
  controllers: [AuthController],
})
export class AdminDashboardModule {}
