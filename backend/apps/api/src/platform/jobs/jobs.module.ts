import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { JobRunner } from './job-runner.js';
import { PgBossService } from './pg-boss.service.js';

/**
 * The queue, available to anything that needs to enqueue work.
 *
 * `JobRunner` is **not** here. Both the API and the worker import this module, and only the
 * worker should consume — so the runner is provided by `WorkerModule` alone (`JobConsumerModule`
 * below). Were it here, every sweep would run twice and the API would poll for work it has no
 * business doing.
 */
@Module({
  providers: [PgBossService],
  exports: [PgBossService],
})
export class JobsModule {}

/**
 * What turns a process into a worker: `JobRunner`, and therefore pg-boss's maintenance loop.
 *
 * A separate module so the choice is one import in `worker.module.ts` rather than a flag read
 * somewhere in the middle — the process that consumes is the process whose graph lists this.
 */
@Module({
  imports: [DiscoveryModule, JobsModule],
  providers: [JobRunner],
})
export class JobConsumerModule {}
