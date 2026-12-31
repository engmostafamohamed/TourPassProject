import { Module } from '@nestjs/common';

import { AuditModule } from '../../modules/audit/index.js';
import { AvailabilityModule } from '../../modules/availability/index.js';
import { CatalogModule } from '../../modules/catalog/index.js';
import { IamModule } from '../../modules/iam/index.js';
import { MediaModule } from '../../modules/media/index.js';
import { PricingModule } from '../../modules/pricing/index.js';
import { RateLimitModule } from '../../platform/http/index.js';
import { AuditLogController } from './audit-log/audit-log.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { InviteController } from './auth/invite.controller.js';
import { DeparturesController } from './programmes/departures.controller.js';
import { PricingController } from './programmes/pricing.controller.js';
import { PublishingController } from './programmes/publishing.controller.js';
import { ProgrammesController } from './programmes/programmes.controller.js';
import { RolesController } from './team/roles.controller.js';
import { StaffController } from './team/staff.controller.js';

/**
 * The back office's HTTP surface, under `/api/v1/admin`.
 *
 * **The fourth portal**, and the first one where every route beyond signing in checks a
 * permission. It imports only the domain modules it uses, so what the admin can reach is one
 * list rather than something inherited: today that is `iam`, `audit`, `catalog` and
 * `media` and `availability`, and each screen from `TP-58` onward brings its own module with it.
 * `MediaModule` arrived with `TP-56`: the programme editor uploads a photograph, and
 * `media_assets` is that module's table. `AvailabilityModule` arrived with `TP-57`, which gave
 * the editor the tab that writes the schedule and the departures.
 *
 * **`InviteController` is the one route here that nobody is signed in for.** Accepting an
 * invitation finishes a staff account, so it belongs to this portal; the person doing it has no
 * session, so it sits outside the permission guard, the way `/auth/password-reset` does in the
 * client dashboard. Its token is what stands in for a cookie.
 *
 * `AuditInterceptor` is **still not applied here, and `TP-55` is where that stopped being a
 * postponement and became a decision** (`D65`). `D64` left a follow-up saying this portal's first
 * write was where it would land; building that write is what showed the follow-up was wrong. Every
 * admin write in this portal records its own row **inside the transaction that does the work** —
 * the four of `TP-72`, the sign-in of `TP-54`, and now the two of `TP-55` — with `before` and
 * `after`. The interceptor runs outside the handler, so it has the request body and no idea what
 * the row held, and "nothing is overwritten" is a claim only the before-and-after supports.
 * Applying it on top would write a **second, worse row for every save**, and skipping the routes
 * that already record would be a list of paths to keep in step. It stays provided, as the net for
 * a write that has no transaction of its own to record from; the day there is one, it goes on
 * that controller.
 */
@Module({
  imports: [
    AuditModule,
    AvailabilityModule,
    CatalogModule,
    IamModule,
    MediaModule,
    // What a programme charges, and the preview of rules nobody has saved yet (`UC-S05`).
    PricingModule,
    RateLimitModule,
  ],
  controllers: [
    AuthController,
    InviteController,
    StaffController,
    RolesController,
    ProgrammesController,
    DeparturesController,
    PricingController,
    PublishingController,
    AuditLogController,
  ],
})
export class AdminDashboardModule {}
