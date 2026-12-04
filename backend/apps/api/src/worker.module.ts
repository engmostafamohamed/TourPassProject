import { Module } from '@nestjs/common';

/**
 * The worker's module graph: the same domain modules as the API, without the HTTP layer.
 * Scheduled jobs and the pg-boss queue are wired in TP-92; until then this process starts and idles.
 */
@Module({})
export class WorkerModule {}
