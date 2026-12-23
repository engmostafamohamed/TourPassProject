import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import type { Job as BossJob, JobWithMetadata as BossJobWithMetadata } from 'pg-boss';

import { PinoLogger } from '../logger/pino.logger.js';
import { JOB_METADATA, type JobDeclaration } from './job.decorator.js';
import { PgBossService } from './pg-boss.service.js';
import { ALL_QUEUES, DEAD_LETTER_QUEUE } from './queues.js';

/**
 * Finds every `@Job` in the worker's graph and subscribes it.
 *
 * **Only the worker provides this.** The API shares the same modules, so the same decorated
 * methods are in its graph too — if it registered them, every sweep would run in both processes
 * and the API would spend its connections polling for work. The split is made by which module
 * lists this provider, not by a flag, so it is visible in the file that decides it.
 *
 * Discovery is `@nestjs/core`'s own `DiscoveryService`, which is already a dependency: no
 * library is added to walk a graph Nest has already built.
 */
@Injectable()
export class JobRunner implements OnApplicationBootstrap {
  constructor(
    private readonly discovery: DiscoveryService,
    private readonly scanner: MetadataScanner,
    private readonly reflector: Reflector,
    private readonly jobs: PgBossService,
    private readonly logger: PinoLogger,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.jobs.superviseHere();

    const handlers = this.findHandlers();
    const unknown = handlers.filter(({ declaration }) => !ALL_QUEUES.includes(declaration.queue));

    // A queue nobody created is a job nobody runs, and pg-boss answers a subscription to one
    // with an error rather than silence. Refusing to start says so at the only moment a person
    // is watching, instead of leaving a sweep quietly undone for a month.
    if (unknown.length > 0) {
      const names = unknown.map(({ declaration }) => declaration.queue).join(', ');
      throw new Error(
        `These queues are handled but not declared in queues.ts, so the deploy step never created them: ${names}`,
      );
    }

    for (const { declaration, run } of handlers) {
      await this.subscribe(declaration, run);
    }

    await this.watchDeadLetters();

    this.logger.log(
      `Running ${String(handlers.length)} job handlers: ${handlers
        .map(({ declaration }) => declaration.queue)
        .join(', ')}`,
      'JobRunner',
    );
  }

  /** Subscribes one handler, and schedules it if it asked for a cron. */
  private async subscribe(
    declaration: JobDeclaration,
    run: (data: unknown) => Promise<unknown>,
  ): Promise<void> {
    const boss = this.jobs.instance();

    // One job at a time per queue. A sweep is not urgent and two copies of it deleting the same
    // rows is work for nothing; a queue that genuinely needs throughput asks for it when it
    // exists, rather than every queue paying for the one that might.
    await boss.work(declaration.queue, { batchSize: 1 }, async ([job]: BossJob<object>[]) => {
      if (!job) return;

      // `?? undefined` is load-bearing, and it was found by running it (`TP-103`). A job that
      // carries no payload — which is every scheduled sweep — arrives with `data: null`, and a
      // handler written `run(now: Date = new Date())` is then handed **null**: a default
      // parameter applies to `undefined` only, so the default never fires and the first use of
      // `now` throws. `expire-quotes` had failed that way on both of the two nights it had ever
      // run, deleting nothing, and nothing said so — the sweep is not load-bearing, so its
      // silence looked exactly like success.
      await run(job.data ?? undefined);
    });

    if (declaration.cron) {
      // Idempotent: pg-boss upserts a schedule by queue name, so a redeploy moves the cron
      // rather than adding a second one.
      await boss.schedule(declaration.queue, declaration.cron);
    }
  }

  /**
   * Says out loud that a job has been given up on.
   *
   * Without this the dead-letter queue is a table nobody reads, which is the same as losing the
   * job with extra steps. `error` is the level on purpose: `D41` sends that to Sentry, and a job
   * that failed five times over an hour is exactly what somebody should be told about.
   *
   * `includeMetadata` is what makes the line worth reading. A dead-lettered job is a *copy* —
   * pg-boss carries the payload over and puts everything about the original in `source*`, so
   * without the metadata the log would say what failed and not where, nor with what error, nor
   * how many attempts it took. All three are the first questions anybody asks.
   */
  private async watchDeadLetters(): Promise<void> {
    await this.jobs
      .instance()
      .work(
        DEAD_LETTER_QUEUE,
        { batchSize: 1, includeMetadata: true },
        async ([job]: BossJobWithMetadata<object>[]) => {
          if (!job) return;
          this.logger.error(
            `A job on "${job.sourceName ?? 'an unknown queue'}" was given up on after ` +
              `${String((job.sourceRetryCount ?? 0) + 1)} attempts and moved to the dead-letter ` +
              `queue. Payload: ${JSON.stringify(job.data)}. Last error: ${JSON.stringify(job.sourceOutput)}`,
            // `error` is `(message, stack, context)`, unlike `log`. There is no stack here — the
            // job failed in another process, possibly hours ago — so the slot is empty and the
            // context is third. Passing it second logged `stack: "JobRunner"` on a real line,
            // which is what the running worker showed.
            undefined,
            'JobRunner',
          );
        },
      );
  }

  /**
   * Every decorated method in the graph, with the instance it belongs to already bound.
   *
   * `getAllMethodNames` walks the prototype, because that is where a decorator leaves its
   * metadata; the function is then read off the *instance*, so calling it keeps `this`.
   */
  private findHandlers(): JobHandler[] {
    const found: JobHandler[] = [];

    for (const wrapper of this.discovery.getProviders()) {
      const instance: unknown = wrapper.instance;
      if (typeof instance !== 'object' || instance === null) continue;

      const prototype: unknown = Object.getPrototypeOf(instance);
      if (typeof prototype !== 'object' || prototype === null) continue;

      for (const name of this.scanner.getAllMethodNames(prototype)) {
        const method: unknown = (instance as Record<string, unknown>)[name];
        if (typeof method !== 'function') continue;

        const declaration = this.reflector.get<JobDeclaration | undefined, string>(
          JOB_METADATA,
          method as (data: unknown) => Promise<unknown>,
        );
        if (!declaration) continue;

        const run = (method as (data: unknown) => Promise<unknown>).bind(instance);
        found.push({ declaration, run });
      }
    }

    return found;
  }
}

/** One decorated method, ready to be handed to pg-boss. */
interface JobHandler {
  declaration: JobDeclaration;
  run: (data: unknown) => Promise<unknown>;
}
