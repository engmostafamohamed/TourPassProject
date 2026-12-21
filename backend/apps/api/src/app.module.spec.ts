import { NestFactory } from '@nestjs/core';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { AppModule } from './app.module.js';

/**
 * Does the application's module graph actually resolve?
 *
 * Nothing else asks. `tsc`, ESLint and `nest build` all pass on a controller whose injected
 * dependency has been written as `import type` — the type is still right and the class is
 * still exported. What disappears is the runtime metadata `emitDecoratorMetadata` writes, so
 * Nest sees `(?)` for the constructor parameter and refuses to start:
 *
 *   UnknownDependenciesException: Nest can't resolve dependencies of the ProgrammesController (?)
 *
 * That happened twice while building TP-33 to TP-35, both times from an editor action, and
 * both times it reached a running process before anything noticed. `D29` records why
 * `@typescript-eslint/consistent-type-imports` is off; this is what enforces it.
 *
 * The database is never reached: Prisma's `onModuleInit` is what connects, and `app.init()` is
 * what calls it, so the graph is built and nothing is opened.
 */

// Replaced before AppModule is imported by the test runner, so the real client is never built.
vi.mock('./platform/database/prisma.service.js', () => ({
  PrismaService: class {
    $queryRaw(): Promise<unknown[]> {
      return Promise.resolve([]);
    }
  },
}));

// And pg-boss, for the same reason: `JobsModule` starts the queue in `onModuleInit`, so without
// this the graph check spends half a minute failing to authenticate against a database that was
// never meant to exist. The point of this file is that the graph *resolves*; whether pg-boss can
// reach PostgreSQL is what the integration suite asks, against a real one.
vi.mock('pg-boss', () => ({
  PgBoss: class {
    on(): void {
      // pg-boss emits on an EventEmitter; the listener only has to exist.
    }
    start(): Promise<void> {
      return Promise.resolve();
    }
    stop(): Promise<void> {
      return Promise.resolve();
    }
  },
  fromPrisma: () => ({}),
}));

const ENV = {
  NODE_ENV: 'test',
  PORT: '4000',
  DATABASE_URL: 'postgresql://unused:unused@127.0.0.1:5432/unused',
  SESSION_SECRET: 'a-test-secret-that-is-long-enough-to-pass',
  LOG_LEVEL: 'fatal',
};

const previous: Record<string, string | undefined> = {};

beforeAll(() => {
  for (const [key, value] of Object.entries(ENV)) {
    previous[key] = process.env[key];
    process.env[key] = value;
  }
});

afterAll(() => {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

let app: Awaited<ReturnType<typeof NestFactory.create>> | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('the application module graph', () => {
  it('resolves every controller and provider', async () => {
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });

    expect(app).toBeDefined();
  });

  it('mounts the website routes under their portal prefix', async () => {
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    await app.init();

    const instance = app.getHttpAdapter().getInstance() as {
      router?: { stack?: { route?: { path?: string } }[] };
    };
    const paths = (instance.router?.stack ?? [])
      .map((layer) => layer.route?.path)
      .filter((path): path is string => typeof path === 'string');

    // `audienceForPath` reads the portal out of the path, so a public route mounted outside
    // `/api/v1/website` would be matched against the wrong session cookie (D39).
    expect(paths).toContain('/api/v1/website/programmes');
    expect(paths).toContain('/api/v1/website/programmes/:slug');
    expect(paths).toContain('/api/v1/website/programmes/:slug/departures');
    expect(paths).toContain('/api/v1/website/programmes/:slug/reviews');
    expect(paths).toContain('/api/v1/website/programmes/:slug/quote');
    expect(paths).toContain('/api/v1/website/cities');
    expect(paths).toContain('/api/v1/website/places');
    expect(paths).toContain('/api/v1/website/deals');

    // And /health stays outside the prefix, where a load balancer polls it.
    expect(paths).toContain('/health');
  });
});
