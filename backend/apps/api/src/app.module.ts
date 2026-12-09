import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';

import { ConfigModule } from './platform/config/index.js';
import { RequestIdMiddleware } from './platform/http/index.js';
import { ServiceController } from './service.controller.js';

/**
 * The API module graph.
 *
 * Domain modules (modules/<domain>) and portals (portals/<portal>) are imported here as they
 * are built. Portals hold the HTTP layer only; business rules live in the domain modules and
 * are reached through each module's index.ts (INFRASTRUCTURE.md §6.4).
 */
@Module({
  imports: [ConfigModule],
  controllers: [ServiceController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // First, and on everything: an error in any other middleware should already have an id.
    consumer.apply(RequestIdMiddleware).forRoutes('{*path}');
  }
}
