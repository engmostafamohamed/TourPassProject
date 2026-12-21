import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConfigService } from '../config/config.service.js';
import type { PrismaTransaction } from '../database/transaction.js';
import type { PinoLogger } from '../logger/pino.logger.js';
// A plain import: `vi.mock` is hoisted above it, so the double is already in place. A dynamic
// `await import` would be top-level await, which this application cannot have — it is CommonJS,
// and vitest transforms a spec to ESM so it would pass here and fail `pnpm typecheck`.
import { PgBossService } from './pg-boss.service.js';

/**
 * The three things about this service that are decisions rather than plumbing:
 *
 *   - it never migrates and never creates a queue, because that is DDL and the application's
 *     database user has no schema rights (`D16`);
 *   - it enqueues through the caller's transaction, which is the guarantee `D2` bought;
 *   - an `error` event has a listener, because pg-boss emits on an EventEmitter and an
 *     unhandled `error` ends the process — a dropped connection would take the API down.
 */

const constructed: Record<string, unknown>[] = [];
const started: unknown[] = [];
const stopped: unknown[] = [];
const sent: { queue: string; data: object; options: unknown }[] = [];
const listeners: { event: string }[] = [];

vi.mock('pg-boss', () => ({
  PgBoss: class {
    constructor(options: Record<string, unknown>) {
      constructed.push(options);
    }
    on(event: string): void {
      listeners.push({ event });
    }
    start(): Promise<void> {
      started.push(true);
      return Promise.resolve();
    }
    stop(options: unknown): Promise<void> {
      stopped.push(options);
      return Promise.resolve();
    }
    send(queue: string, data: object, options: unknown): Promise<string> {
      sent.push({ queue, data, options });
      return Promise.resolve('job-id');
    }
  },
  fromPrisma: (tx: unknown) => ({ wrapped: tx }),
}));

const config = {
  databaseUrl: 'postgresql://app:app@localhost:5432/tourpass',
  jobsSchema: 'pgboss_test',
} as ConfigService;

const logger = { error: vi.fn(), log: vi.fn() } as unknown as PinoLogger;

function fresh() {
  constructed.length = 0;
  started.length = 0;
  stopped.length = 0;
  sent.length = 0;
  listeners.length = 0;
  return new PgBossService(config, logger);
}

describe('TP-92: PgBossService', () => {
  let service: PgBossService;

  beforeEach(() => {
    service = fresh();
  });

  it('never migrates and never supervises in the API', async () => {
    await service.onModuleInit();

    expect(constructed[0]).toMatchObject({
      schema: 'pgboss_test',
      migrate: false,
      supervise: false,
    });
    expect(started).toHaveLength(1);
  });

  it('supervises only where the worker said so', async () => {
    service.superviseHere();
    await service.onModuleInit();

    expect(constructed[0]).toMatchObject({ supervise: true });
  });

  it('listens for errors, so a dropped connection cannot end the process', async () => {
    await service.onModuleInit();

    expect(listeners).toEqual([{ event: 'error' }]);
  });

  it('enqueues through the caller’s transaction', async () => {
    await service.onModuleInit();
    const tx = { marker: 'the caller’s transaction' } as unknown as PrismaTransaction;

    await service.sendInTransaction(tx, 'event.BookingHeld', { bookingId: 'b1' });

    expect(sent).toEqual([
      {
        queue: 'event.BookingHeld',
        data: { bookingId: 'b1' },
        options: { db: { wrapped: tx } },
      },
    ]);
  });

  it('stops gracefully and hands the connections back', async () => {
    await service.onModuleInit();

    await service.onApplicationShutdown();

    // `graceful` lets a job in flight finish; `close` is what lets a test process exit.
    expect(stopped).toEqual([{ graceful: true, close: true }]);
  });

  it('says so rather than enqueueing into nothing before it has started', () => {
    expect(() => service.instance()).toThrow('has not started');
  });
});
