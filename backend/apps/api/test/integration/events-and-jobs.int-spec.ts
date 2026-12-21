import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { eventQueue } from '@tourpass/shared';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { EventBus } from '../../src/platform/events/index.js';
import { PgBossService, QUEUE_DEFAULTS } from '../../src/platform/jobs/index.js';
import { WorkerModule } from '../../src/worker.module.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-92`: the event bus and the jobs, against a real PostgreSQL and a real pg-boss.
 *
 * Everything here is a claim a unit test cannot make. That an event enqueued inside a
 * transaction *disappears with it* is a claim about what a database did with two writes; that a
 * worker in another module graph actually picks the job up is a claim about two processes
 * agreeing on a queue name; and that a job retried five times ends up in the dead-letter queue
 * is pg-boss's behaviour given this product's own policy, which is exactly the part that would
 * be silently wrong if `QUEUE_DEFAULTS` were shaped differently from what it reads like.
 *
 * It needs the queues to exist, which `pnpm db:deploy` creates — the same command that applies
 * the migrations, for the reason `D16` gives.
 */

let api: TestApi;
let jobs: PgBossService;
let bus: EventBus;

beforeAll(async () => {
  api = await startApi();
  jobs = api.get(PgBossService);
  bus = api.get(EventBus);
});

afterAll(async () => {
  await api.close();
});

/** Waits for something a job does, rather than for a fixed number of milliseconds. */
async function until(what: string, ready: () => Promise<boolean>, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out after ${String(timeoutMs)}ms waiting for: ${what}`);
}

describe('TP-92: an event is published inside the transaction that caused it (D2)', () => {
  const heldUntil = new Date().toISOString();

  it('leaves no job behind when the transaction rolls back', async () => {
    // This is the whole reason the queue lives in the same database. With Redis the job would
    // already have been sent, and a worker would be confirming a booking that does not exist.
    const bookingId = randomUUID();

    await expect(
      api.prisma.$transaction(async (tx) => {
        await bus.publish(tx, 'BookingHeld', { bookingId, reference: 'TP-ROLL-0001', heldUntil });
        throw new Error('the booking failed after its event was published');
      }),
    ).rejects.toThrow('the booking failed after its event was published');

    const found = await jobs.instance().findJobs(eventQueue('BookingHeld'), { data: { bookingId } });
    expect(found).toEqual([]);
  });

  it('leaves exactly one job, carrying the payload, when it commits', async () => {
    const bookingId = randomUUID();

    await api.prisma.$transaction(async (tx) => {
      await bus.publish(tx, 'BookingHeld', { bookingId, reference: 'TP-GOOD-0002', heldUntil });
    });

    const found = await jobs.instance().findJobs(eventQueue('BookingHeld'), { data: { bookingId } });

    expect(found).toHaveLength(1);
    expect(found[0]?.data).toEqual({ bookingId, reference: 'TP-GOOD-0002', heldUntil });

    // Nothing consumes `BookingHeld` yet — `TP-41` publishes it and a later story handles it —
    // so the job would sit in the queue for the fortnight pg-boss keeps it. Taken away here so
    // a second run of this suite starts where the first one did.
    await jobs.instance().deleteJob(eventQueue('BookingHeld'), found[0]?.id ?? '');
  });
});

describe('TP-92: the worker runs what the queue holds', () => {
  let worker: INestApplicationContext;

  beforeAll(async () => {
    // The worker's own module graph, started the way `worker.ts` starts it. Not the API's: the
    // point is that one process enqueues and a different one runs the work.
    worker = await NestFactory.createApplicationContext(WorkerModule, {
      logger: false,
      abortOnError: false,
    });
  });

  afterAll(async () => {
    await worker.close();
  });

  it('runs the idempotency sweep, and the key it should have collected is gone', async () => {
    const idemKey = `tp-92:${randomUUID()}`;
    await api.prisma.idempotencyKey.create({
      data: {
        idemKey,
        scope: 'tp-92',
        requestHash: 'not a real request',
        // An hour past its twenty-four. `TP-93` left this sweep to this task.
        expiresAt: new Date(Date.now() - 3_600_000),
      },
    });

    await jobs.send('expire-idempotency-keys');

    await until('the expired idempotency key to be deleted', async () => {
      const row = await api.prisma.idempotencyKey.findUnique({ where: { idemKey } });
      return row === null;
    });
  });

  it('leaves a key that is still live alone', async () => {
    const idemKey = `tp-92:${randomUUID()}`;
    await api.prisma.idempotencyKey.create({
      data: {
        idemKey,
        scope: 'tp-92',
        requestHash: 'not a real request',
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    });

    await jobs.send('expire-idempotency-keys');
    await new Promise((resolve) => setTimeout(resolve, 2_000));

    expect(await api.prisma.idempotencyKey.findUnique({ where: { idemKey } })).not.toBeNull();
    await api.prisma.idempotencyKey.delete({ where: { idemKey } });
  });
});

describe('TP-92: a job that fails is retried, and then dead-lettered', () => {
  // Its own queue, with this product's policy and two of its numbers shrunk: `retryDelay: 10`
  // with backoff puts the fifth attempt an hour out, and a test that waits an hour is a test
  // nobody runs. What is under test is the *shape* — that `retryBackoff` retries at all, and
  // that `deadLetter` really carries a given-up job somewhere a person can find it.
  const QUEUE = 'tp92-retry-proof';

  // **And its own dead letter, not the product's.** Watching `dead-letter` itself made this file
  // pass alone and fail in the full suite: a worker is running in `docker compose`, `JobRunner`
  // subscribes it to that queue, and the two consumers then race for the job — the test loses
  // about half the time. A queue nothing else consumes is the only version of this test that
  // says something about the code rather than about what happens to be running.
  const DEAD_LETTER = 'tp92-dead-letter-proof';
  const { deadLetter: _unused, ...policy } = QUEUE_DEFAULTS;

  const attempts: { marker: string; at: number }[] = [];
  const deadLettered: { marker: string; sourceName: string | null }[] = [];

  beforeAll(async () => {
    const boss = jobs.instance();
    // The dead letter first: `createQueue` resolves the queue it is pointed at, which is also why
    // `ALL_QUEUES` puts the real one first.
    await boss.createQueue(DEAD_LETTER, policy);
    await boss.createQueue(QUEUE, {
      ...policy,
      retryLimit: 1,
      retryDelay: 1,
      deadLetter: DEAD_LETTER,
    });

    await boss.work<{ marker: string; mode: string }>(QUEUE, { batchSize: 1 }, async ([job]) => {
      if (!job) return;
      attempts.push({ marker: job.data.marker, at: Date.now() });
      const soFar = attempts.filter((a) => a.marker === job.data.marker).length;
      if (job.data.mode === 'always' || soFar === 1) {
        throw new Error(`failed on purpose, attempt ${String(soFar)}`);
      }
    });

    // No explicit type argument: `includeMetadata: true` has to be inferred as the literal for
    // the handler to be handed the metadata, and naming `ReqData` makes the options type widen.
    await boss.work(DEAD_LETTER, { batchSize: 1, includeMetadata: true }, async ([job]) => {
      if (!job) return;
      const { marker } = job.data as { marker: string };
      deadLettered.push({ marker, sourceName: job.sourceName });
    });
  });

  afterAll(async () => {
    const boss = jobs.instance();
    // Stop consuming before the queue is removed, or the worker goes on polling a queue that is
    // no longer there and fills the log with errors about it.
    await boss.offWork(QUEUE);
    await boss.offWork(DEAD_LETTER);
    await boss.deleteQueue(QUEUE);
    await boss.deleteQueue(DEAD_LETTER);
  });

  it('retries after a delay and succeeds on the second attempt', async () => {
    const marker = randomUUID();

    await jobs.send(QUEUE, { marker, mode: 'recover' });

    await until('the job to be retried', async () => {
      await Promise.resolve();
      return attempts.filter((a) => a.marker === marker).length === 2;
    });

    const [first, second] = attempts.filter((a) => a.marker === marker);
    // Backoff, not an immediate re-run: `retryDelay: 1` with `retryBackoff` is a second or two.
    // The point is that there *is* a delay — a broken dependency retried instantly is how a
    // small outage becomes a large one.
    expect((second?.at ?? 0) - (first?.at ?? 0)).toBeGreaterThanOrEqual(900);
  });

  it('moves a job that has failed every attempt to the dead-letter queue', async () => {
    const marker = randomUUID();

    await jobs.send(QUEUE, { marker, mode: 'always' });

    await until('the job to be dead-lettered', async () => {
      await Promise.resolve();
      return deadLettered.some((entry) => entry.marker === marker);
    });

    // And the dead letter says which queue gave up, which is what `JobRunner` logs.
    expect(deadLettered.find((entry) => entry.marker === marker)?.sourceName).toBe(QUEUE);
  });
});
