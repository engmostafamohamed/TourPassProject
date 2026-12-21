import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';

import { PinoLogger } from './platform/logger/index.js';
import { WorkerModule } from './worker.module.js';

/**
 * The background worker: the same code as the API, started without an HTTP server.
 *
 * All scheduled work goes through pg-boss, so a job runs once however many instances exist
 * (`D2`) — which is the reason this file can be deployed as two containers without thinking
 * about it, and the reason nothing here holds a `setInterval`.
 *
 * `enableShutdownHooks` is what makes a rolling deploy safe: it lets `PgBossService` stop the
 * queue gracefully, so a sweep in flight finishes instead of being killed between two deletes.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });

  // The same logger the API uses, so a job's line and a request's line are the same shape in the
  // same place (`D41`). `bufferLogs` holds Nest's own start-up lines until it is set.
  app.useLogger(app.get(PinoLogger));
  app.enableShutdownHooks();

  // `JobRunner` logs what it subscribed to on bootstrap; it is the honest answer to "is the
  // worker doing anything", and a deploy that registered nothing says so.
}

void bootstrap();
