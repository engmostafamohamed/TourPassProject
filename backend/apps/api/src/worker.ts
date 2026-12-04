import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

/**
 * The background worker: the same code as the API, started without an HTTP server.
 * All scheduled work goes through pg-boss so a job runs once however many instances exist (D2).
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();

  Logger.log('Worker started; no jobs registered yet (TP-92)', 'Worker');
}

void bootstrap();
