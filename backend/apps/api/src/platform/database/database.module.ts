import { Global, Module } from '@nestjs/common';

import { PrismaService } from './prisma.service.js';

/**
 * Global for the same reason ConfigModule is: nearly every domain module reaches the database,
 * and threading one import through twenty of them teaches nobody anything.
 *
 * What a module may do with it is still bounded — a portal may not import Prisma at all, and
 * dependency-cruiser fails the build if one tries (INFRASTRUCTURE.md §6.4).
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
