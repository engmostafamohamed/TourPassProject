import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import {
  AuthModule,
  RequireActorGuard,
  RequirePermissionGuard,
  SessionMiddleware,
} from './platform/auth/index.js';
import { ConfigModule } from './platform/config/index.js';
import { DatabaseModule } from './platform/database/index.js';
import { HealthController } from './platform/health/index.js';
import { RequestIdMiddleware } from './platform/http/index.js';
import { LoggerModule } from './platform/logger/index.js';
import { ServiceController } from './service.controller.js';

/**
 * The API module graph.
 *
 * Domain modules (modules/<domain>) and portals (portals/<portal>) are imported here as they
 * are built. Portals hold the HTTP layer only; business rules live in the domain modules and
 * are reached through each module's index.ts (INFRASTRUCTURE.md §6.4).
 */
@Module({
  imports: [ConfigModule, LoggerModule, DatabaseModule, AuthModule],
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
