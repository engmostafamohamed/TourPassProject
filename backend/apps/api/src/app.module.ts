import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { APP_GUARD, RouterModule } from '@nestjs/core';

import {
  AuthModule,
  RequireActorGuard,
  RequirePermissionGuard,
  SessionMiddleware,
} from './platform/auth/index.js';
import { ConfigModule } from './platform/config/index.js';
import { DatabaseModule } from './platform/database/index.js';
import { EventsModule } from './platform/events/index.js';
import { HealthController } from './platform/health/index.js';
import { RequestIdMiddleware } from './platform/http/index.js';
import { JobsModule } from './platform/jobs/index.js';
import { LoggerModule } from './platform/logger/index.js';
import { StorageModule } from './platform/storage/index.js';
import { AuditModule } from './modules/audit/index.js';
import { NotificationsModule } from './modules/notifications/index.js';
import { AdminDashboardModule } from './portals/admin-dashboard/index.js';
import { ClientDashboardModule } from './portals/client-dashboard/index.js';
import { WebsiteModule } from './portals/website/index.js';
import { WebhooksModule } from './portals/webhooks/index.js';
import { ServiceController } from './service.controller.js';

/**
 * The API module graph.
 *
 * Domain modules (modules/<domain>) and portals (portals/<portal>) are imported here as they
 * are built. Portals hold the HTTP layer only; business rules live in the domain modules and
 * are reached through each module's index.ts (INFRASTRUCTURE.md §6.4).
 */
@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    DatabaseModule,
    AuthModule,

    // The queue, so a command can publish an event inside the transaction that caused it (D2).
    // `JobConsumerModule` is deliberately absent: the API enqueues and the worker runs. The same
    // `@Job` methods are in this graph — they come with the modules that own their tables — and
    // nothing here subscribes to them (TP-92).
    JobsModule,
    EventsModule,

    // For `/health`, which asks the bucket whether it is there. The catalogue imports it too,
    // for the URL of a photograph (`TP-452`).
    StorageModule,

    // The outbox. The API only ever *writes* a message — in the same transaction as the thing
    // that caused it — and the worker is what sends it, the same split as every other job
    // (`D36`, `TP-103`).
    NotificationsModule,

    // The audit log. Here rather than inside one portal because three unrelated things write to
    // it — a sign-in, an admin save and a job reporting a finding — and it imports nothing, so
    // it cannot be part of a cycle whichever of them reaches for it (`TP-461`).
    //
    // Its interceptor is provided and **not applied**: applying it globally would record the
    // website's and the client dashboard's writes too, which is not what *"every admin write"*
    // means. `TP-54`'s admin portal is what applies it.
    AuditModule,

    WebsiteModule,
    WebhooksModule,
    ClientDashboardModule,
    AdminDashboardModule,

    // The portal prefixes, in one list. A controller inside a portal names only its own
    // feature, so none of them can be mounted under the wrong one by a typo — and the prefix
    // is not cosmetic: `audienceForPath` reads it to decide which session cookie the request
    // may use (D39). A route under the wrong prefix would read the wrong cookie.
    RouterModule.register([
      { path: 'website', module: WebsiteModule },
      { path: 'client', module: ClientDashboardModule },
      { path: 'admin', module: AdminDashboardModule },
    ]),
  ],
  // HealthController answers outside the api/v1 prefix; main.ts excludes its path.
  controllers: [ServiceController, HealthController],
  providers: [
    // Registered once, for every route in every portal. A route says what it needs with
    // `@RequirePermission` or `@RequireActor`; a route that says nothing is open, and whether
    // it should have been is a review question. Per-controller `@UseGuards` is the alternative,
    // and the one endpoint that forgets it is the one that leaks.
    { provide: APP_GUARD, useClass: RequireActorGuard },
    { provide: APP_GUARD, useClass: RequirePermissionGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Order matters: the request id comes first so an error anywhere after it already has one,
    // and the session comes before any guard can ask who the actor is.
    consumer.apply(RequestIdMiddleware, SessionMiddleware).forRoutes('{*path}');
  }
}
