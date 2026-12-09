import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../generated/prisma/client.js';
import { ConfigService } from '../config/config.service.js';

/**
 * The one database client, tied to the application's lifetime.
 *
 * Prisma 7 has no built-in engine: it talks to PostgreSQL through a driver adapter, and refuses
 * to be constructed without one. The seed builds the same adapter for itself.
 *
 * Modules depend on this, never on `new PrismaClient()`. One pool, closed when Nest shuts down,
 * so a deploy does not leave connections behind.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('database');

  constructor(config: ConfigService) {
    super({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
