import 'reflect-metadata';

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { BACKEND_VERSION } from '@tourpass/shared';

import { AppModule } from './app.module.js';
import { configureHttp, NEST_APP_OPTIONS } from './app.setup.js';
import { ConfigService } from './platform/config/index.js';
import { buildDocument, serveDocs } from './platform/http/index.js';
import { PinoLogger } from './platform/logger/index.js';
import { flushSentry, initSentry } from './platform/observability/index.js';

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

  const app = await NestFactory.create(AppModule, NEST_APP_OPTIONS);

  // Before anything else is logged, so even the startup lines are JSON and redacted. The
  // buffered lines are replayed through it, not lost.
  app.useLogger(app.get(PinoLogger));

  const config = app.get(ConfigService);

  // The prefix, the error shape and the allowed browser origins, from the one place the
  // integration tests read them too, so a test cannot boot a different application from the
  // one that ships (app.setup.ts).
  configureHttp(app, {
    allowedOrigins: config.allowedOrigins,
    trustProxyHops: config.trustProxyHops,
  });
  app.enableShutdownHooks();

  const reporting = initSentry({
    dsn: config.sentryDsn,
    environment: config.nodeEnv,
    release: BACKEND_VERSION,
  });

  // Reports in flight survive a rolling restart; without this the last errors before a deploy
  // are the ones that never arrive.
  process.on('beforeExit', () => void flushSentry());

  // The documentation pages, outside production only. Serving the admin portal's document to
  // the open internet hands a reader the whole back office; see serveDocs.
  const docs = config.nodeEnv !== 'production';
  if (docs) serveDocs(app, buildDocument(app));

  await app.listen(config.port);

  // The address the outside world uses, not `localhost`, which these lines said in every
  // environment: on a server that is the one machine the API is certainly *not* reached at,
  // and a boot log is read when something is already wrong.
  Logger.log(`API listening on ${config.publicApiUrl}/api/v1 (${config.nodeEnv})`, 'Bootstrap');
  Logger.log(`health at ${config.publicApiUrl}/health`, 'Bootstrap');
  if (docs) {
    Logger.log(`API docs at ${config.publicApiUrl}/api/docs/website`, 'Bootstrap');
  }
  if (!reporting) Logger.log('SENTRY_DSN is not set, so errors are logged and not reported', 'Bootstrap');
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
