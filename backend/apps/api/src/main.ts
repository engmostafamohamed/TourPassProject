import 'reflect-metadata';

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { ConfigService } from './platform/config/index.js';
import { ProblemDetailsFilter } from './platform/http/index.js';

/**
 * The API process. The worker runs the same modules from worker.ts.
 *
 * The environment is read and checked before Nest is built, so a missing variable stops the
 * process here with a message naming it, rather than halfway through wiring a module.
 */
/**
 * Load backend/.env, the file a developer copies from .env.example. Node does not do it and
 * nor does Nest; prisma.config.ts does the same thing for the Prisma CLI. In Docker and in CI
 * the variables are already in the environment and nothing is read.
 *
 * Resolved from the built file rather than the working directory, so it works whether the
 * process was started from backend/, from apps/api/, or by a supervisor from anywhere.
 */
function loadDotEnv(): void {
  const appRoot = join(__dirname, '..');
  for (const file of [join(appRoot, '..', '..', '.env'), join(appRoot, '.env')]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

async function bootstrap(): Promise<void> {
  loadDotEnv();

  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  await app.listen(config.port);

  Logger.log(`API listening on http://localhost:${config.port}/api/v1 (${config.nodeEnv})`, 'Bootstrap');
}

void bootstrap().catch((error: unknown) => {
  // The environment being wrong is the common case, and its message says which variable.
  Logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error), 'Bootstrap');
  // `bufferLogs` holds every line until the application is ready. A failure before that point
  // is exactly when the lines are needed, so they are flushed by hand here — without this the
  // process exits 1 and prints nothing at all, which is the worst possible startup failure.
  Logger.flush();
  process.exitCode = 1;
});
