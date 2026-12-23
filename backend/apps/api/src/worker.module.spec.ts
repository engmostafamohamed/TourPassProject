import { NestFactory } from '@nestjs/core';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { eventQueue } from '@tourpass/shared';

import { SCHEDULED_QUEUES, SWEEP_QUEUES } from './platform/jobs/queues.js';
import { WorkerModule } from './worker.module.js';

/**
 * Does the worker actually run the jobs this product declares?
 *
 * `app.module.spec.ts` asks the same question of the API's graph and exists because an editor
 * turning an injected import into `import type` passes `tsc`, ESLint and `nest build` and then
 * refuses to start. This file asks one thing more, which is the one that matters here: **every
 * sweep in `queues.ts` has a handler in this graph**. A queue declared with nothing handling it
 * is a table that is never emptied, and it is silent — the deploy creates the queue, the cron
 * fires, the job sits in `created` for ever and no log line says anything is wrong.
 *
 * It subscribes against a recording double rather than a real queue on purpose: what is under
 * test is the wiring, and whether pg-boss can reach PostgreSQL is the integration suite's
 * question, against a real one.
 *
 * `SCHEDULED_QUEUES` is checked the same way and matters more: a sweep that never runs leaves a
 * table growing, while `expire-holds` never running leaves seats blocked on bookings nobody paid
 * for, and nothing else in the product compensates for it (`TP-76`).
 */

const subscribed: string[] = [];
const scheduled: { queue: string; cron: string }[] = [];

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
    work(queue: string): Promise<string> {
      subscribed.push(queue);
      return Promise.resolve('');
    }
    schedule(queue: string, cron: string): Promise<void> {
      scheduled.push({ queue, cron });
      return Promise.resolve();
    }
  },
  fromPrisma: () => ({}),
}));

vi.mock('./platform/database/prisma.service.js', () => ({
  PrismaService: class {},
}));

const ENV = {
  NODE_ENV: 'test',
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

let worker: Awaited<ReturnType<typeof NestFactory.createApplicationContext>> | undefined;

afterEach(async () => {
  await worker?.close();
  worker = undefined;
  subscribed.length = 0;
  scheduled.length = 0;
});

async function startWorker(): Promise<void> {
  worker = await NestFactory.createApplicationContext(WorkerModule, {
    logger: false,
    abortOnError: false,
  });
}

describe('TP-92: the worker', () => {
  it('resolves every provider in its graph', async () => {
    await startWorker();

    expect(worker).toBeDefined();
  });

  it('subscribes to every sweep the product declares', async () => {
    await startWorker();

    for (const queue of SWEEP_QUEUES) {
      expect(subscribed).toContain(queue);
    }
  });

  it('subscribes to every scheduled job the product declares', async () => {
    await startWorker();

    for (const queue of SCHEDULED_QUEUES) {
      expect(subscribed).toContain(queue);
    }
  });

  it('watches the dead-letter queue, or a given-up job is lost in silence', async () => {
    await startWorker();

    expect(subscribed).toContain('dead-letter');
  });

  it('gives every sweep and every scheduled job a cron, in UTC (D12)', async () => {
    await startWorker();

    for (const queue of [...SWEEP_QUEUES, ...SCHEDULED_QUEUES]) {
      expect(scheduled.find((entry) => entry.queue === queue)?.cron).toMatch(/^[\d ,*/-]+$/);
    }
  });

  /**
   * The event half, which `TP-92` left empty on purpose: the bus existed and nothing consumed an
   * event until `TP-46`. Only the one queue that has a handler is asserted — the other three are
   * declared and deliberately unconsumed, and asserting them would be asserting work nobody has
   * done.
   */
  it('TP-46 subscribes to BookingCancelled, or a voucher use is never given back', async () => {
    await startWorker();

    expect(subscribed).toContain(eventQueue('BookingCancelled'));
  });

  it('subscribes to each queue once', async () => {
    await startWorker();

    expect(new Set(subscribed).size).toBe(subscribed.length);
  });
});
