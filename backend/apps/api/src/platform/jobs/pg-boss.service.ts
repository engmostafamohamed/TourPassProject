import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { fromPrisma, PgBoss } from 'pg-boss';

import { ConfigService } from '../config/config.service.js';
import type { PrismaTransaction } from '../database/transaction.js';
import { PinoLogger } from '../logger/pino.logger.js';

/**
 * The queue, which lives in the same PostgreSQL database as everything else (`D2`).
 *
 * That is not only one service fewer to run. Because the queue is a table, a job can be enqueued
 * **in the same transaction** as the work that caused it, so a booking cannot be saved while its
 * confirmation is lost, and no job is ever left behind by a transaction that rolled back. Redis
 * would need an outbox table to say the same thing.
 *
 * **It never migrates and never creates a queue.** Installing the schema is DDL and `D16` gives
 * this process's database user no schema rights, so `scripts/deploy-queues.mts` does it as the
 * owner in the same deploy step as `prisma migrate deploy` — and `migrate: false` is therefore
 * not a preference: with no install this process refuses to start, which is the intended way to
 * find out that a deploy skipped the step. Queue creation is in the same script for the reasons
 * `queues.ts` sets out; it is not itself DDL unless a queue is partitioned.
 *
 * `supervise` is the maintenance loop that archives completed jobs and keeps the partitions
 * tidy. Only the worker runs it: two processes doing the same housekeeping is wasted work, and
 * the API should spend its connections on requests.
 */
@Injectable()
export class PgBossService implements OnModuleInit, OnApplicationShutdown {
  private boss?: PgBoss;

  constructor(
    private readonly config: ConfigService,
    private readonly logger: PinoLogger,
  ) {}

  /** Whether this process runs pg-boss's maintenance. Set by the worker; see `JobRunner`. */
  private supervise = false;

  superviseHere(): void {
    this.supervise = true;
  }

  async onModuleInit(): Promise<void> {
    const boss = new PgBoss({
      connectionString: this.config.databaseUrl,
      schema: this.config.jobsSchema,
      migrate: false,
      supervise: this.supervise,
    });

    // pg-boss emits on its own EventEmitter. Without a listener, `error` is an unhandled event
    // and Node ends the process — a dropped database connection would take the API down with it.
    boss.on('error', (error) => {
      // `error(message, stack, context)`: the stack is the second argument, the context the
      // third. pg-boss hands over a real Error here, so there is a stack worth keeping.
      this.logger.error(
        `The job queue reported an error: ${messageOf(error)}`,
        error instanceof Error ? error.stack : undefined,
        'PgBoss',
      );
    });

    await boss.start();
    this.boss = boss;
  }

  async onApplicationShutdown(): Promise<void> {
    // `graceful` lets a job in flight finish rather than being killed mid-write, which matters
    // on a rolling deploy: the alternative is a sweep that has deleted half of what it meant to.
    // `close` hands the connection pool back, which an integration test needs or the process
    // keeps a handle open and vitest never exits.
    await this.boss?.stop({ graceful: true, close: true });
    this.boss = undefined;
  }

  /**
   * Enqueues a job **inside the caller's transaction**.
   *
   * `fromPrisma` is pg-boss's own adapter: it wraps the transaction client as the `db` the
   * insert runs on, so the job row and the caller's rows commit or roll back together. This is
   * the whole reason `D2` chose a queue that lives in the database.
   *
   * Passing no transaction is deliberately not possible here. A caller who wants to enqueue
   * outside a transaction is almost always a caller who has not noticed they are in one, and
   * `EventBus` is the only thing that publishes.
   */

  async sendInTransaction(tx: PrismaTransaction, queue: string, data: object): Promise<void> {
    await this.instance().send(queue, data, { db: fromPrisma(tx) });
  }

  /** Enqueues a job on its own, for a caller with nothing to be consistent with. */
  async send(queue: string, data: object = {}): Promise<void> {
    await this.instance().send(queue, data);
  }

  /** The instance, for the worker's own `work` and `schedule` calls. */
  instance(): PgBoss {
    if (!this.boss) throw new Error('The job queue has not started yet.');
    return this.boss;
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
