import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PinoLogger } from '../logger/pino.logger.js';
import { Job } from './job.decorator.js';
import { JobRunner } from './job-runner.js';
import type { PgBossService } from './pg-boss.service.js';
import { DEAD_LETTER_QUEUE } from './queues.js';

/**
 * What this asks is whether a decorated method is actually *found*, and the answer is not
 * obvious: the metadata is left on the prototype and the function has to be read off the
 * instance so that calling it keeps `this`. A runner that discovers nothing starts cleanly and
 * runs no jobs, which looks exactly like a product with nothing to do.
 *
 * `MetadataScanner` and `Reflector` are the real ones — they are pure, and a fake of either
 * would be a fake of the thing under test.
 */

class SweepHolder {
  ran: unknown[] = [];

  @Job('expire-sessions', { cron: '20 3 * * *' })
  async sweep(data: unknown): Promise<void> {
    // `this` has to be the instance, or every handler in the product is a method called on
    // nothing. Pushing to a field is the cheapest way to prove the binding survived.
    this.ran.push(data);
    return Promise.resolve();
  }

  notAJob(): void {
    // Here to be skipped: a method with no `@Job` must not become a subscription.
  }
}

/**
 * The shape every scheduled sweep has: a time it can be given, and a default for when it is not.
 *
 * It is a fixture of its own because the difference matters and `SweepHolder` cannot show it — a
 * parameter with no default takes `null` quite happily, and a parameter with one does not.
 */
class DatedHolder {
  seen: unknown[] = [];

  @Job('expire-quotes', { cron: '20 3 * * *' })
  async sweep(now: Date = FALLBACK): Promise<void> {
    this.seen.push(now);
    return Promise.resolve();
  }
}

const FALLBACK = new Date('2026-01-01T00:00:00.000Z');

class Undeclared {
  @Job('expire-nothing')
  async stray(): Promise<void> {
    return Promise.resolve();
  }
}

interface Subscription {
  queue: string;
  options: unknown;
  handler: (jobs: Record<string, unknown>[]) => Promise<void>;
}

function build(instances: object[]) {
  const subscriptions: Subscription[] = [];
  const schedules: { queue: string; cron: string }[] = [];

  const boss = {
    work: (queue: string, options: unknown, handler: Subscription['handler']) => {
      subscriptions.push({ queue, options, handler });
      return Promise.resolve('');
    },
    schedule: (queue: string, cron: string) => {
      schedules.push({ queue, cron });
      return Promise.resolve();
    },
  };

  const jobs = {
    superviseHere: vi.fn(),
    instance: () => boss,
  } as unknown as PgBossService;

  const discovery = {
    getProviders: () => instances.map((instance) => ({ instance })),
  } as unknown as DiscoveryService;

  const logger = { log: vi.fn(), error: vi.fn() } as unknown as PinoLogger;

  const runner = new JobRunner(discovery, new MetadataScanner(), new Reflector(), jobs, logger);
  return { runner, subscriptions, schedules, jobs, logger };
}

describe('TP-92: JobRunner', () => {
  let holder: SweepHolder;

  beforeEach(() => {
    holder = new SweepHolder();
  });

  it('subscribes every decorated method it finds, and nothing else', async () => {
    const { runner, subscriptions } = build([holder, { plain: true }]);

    await runner.onApplicationBootstrap();

    expect(subscriptions.map((s) => s.queue)).toEqual(['expire-sessions', DEAD_LETTER_QUEUE]);
  });

  it('calls the handler on its own instance, with the job data', async () => {
    const { runner, subscriptions } = build([holder]);
    await runner.onApplicationBootstrap();

    await subscriptions[0]?.handler([{ data: { why: 'sent by hand' } }]);

    expect(holder.ran).toEqual([{ why: 'sent by hand' }]);
  });

  it('lets a handler’s own default apply when the job carries no payload', async () => {
    const dated = new DatedHolder();
    const { runner, subscriptions } = build([dated]);
    await runner.onApplicationBootstrap();

    // **pg-boss stores `data: null` for a scheduled job**, and a default parameter applies to
    // `undefined` only — so handing the handler `job.data` unchanged defeats every default in
    // the product. `expire-quotes` threw on both of the two nights it had ever run, and nothing
    // said so: the sweep is not load-bearing, so its silence looked like success (`TP-103`).
    await subscriptions[0]?.handler([{ data: null }]);

    expect(dated.seen).toEqual([FALLBACK]);
  });

  it('asks pg-boss for one job at a time', async () => {
    const { runner, subscriptions } = build([holder]);
    await runner.onApplicationBootstrap();

    expect(subscriptions[0]?.options).toEqual({ batchSize: 1 });
  });

  it('schedules the cron a job declared', async () => {
    const { runner, schedules } = build([holder]);
    await runner.onApplicationBootstrap();

    expect(schedules).toEqual([{ queue: 'expire-sessions', cron: '20 3 * * *' }]);
  });

  it('turns on pg-boss maintenance, which only the worker does', async () => {
    const { runner, jobs } = build([holder]);
    await runner.onApplicationBootstrap();

    expect(jobs.superviseHere).toHaveBeenCalled();
  });

  it('watches the dead-letter queue and says so at error level', async () => {
    // `error` is the level because `D41` sends it to Sentry. A dead letter nobody is told about
    // is a lost job with extra steps.
    const { runner, subscriptions, logger } = build([holder]);
    await runner.onApplicationBootstrap();

    const deadLetter = subscriptions.find((s) => s.queue === DEAD_LETTER_QUEUE);
    await deadLetter?.handler([
      {
        data: { reference: 'TP-ABUS-9178' },
        sourceName: 'event.BookingConfirmed',
        sourceRetryCount: 5,
        sourceOutput: { message: 'the mail provider refused it' },
      },
    ]);

    // The payload alone would not say which queue failed: a dead-lettered job is a copy, and
    // everything about the original is in `source*`.
    const [message, stack, context] = vi.mocked(logger.error).mock.calls[0] ?? [];

    // `PinoLogger.error` is Nest's `(message, stack, context)` while `log` is `(message,
    // context)`. Passing the context second logged `stack: "JobRunner"` on a real worker, and
    // nothing failed — so the position is asserted here rather than left to be noticed again.
    expect(stack).toBeUndefined();
    expect(context).toBe('JobRunner');

    expect(message).toContain('event.BookingConfirmed');
    expect(message).toContain('6 attempts');
    expect(message).toContain('TP-ABUS-9178');
    expect(message).toContain('the mail provider refused it');
  });

  it('refuses to start when it handles a queue the deploy step never created', async () => {
    // The alternative is pg-boss answering the subscription with an error nobody reads, and a
    // sweep quietly undone for a month.
    const { runner } = build([new Undeclared()]);

    await expect(runner.onApplicationBootstrap()).rejects.toThrow('expire-nothing');
  });
});
