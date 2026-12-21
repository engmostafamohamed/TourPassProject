import { SetMetadata } from '@nestjs/common';

/** Where `@Job` leaves what it was told, for `JobRunner` to find. */
export const JOB_METADATA = 'tp:job';

export interface JobDeclaration {
  /** The queue this method handles. One of `ALL_QUEUES`; nothing else has a queue to run on. */
  queue: string;
  /**
   * When to run it, as a cron expression in **UTC** (`D12`).
   *
   * Omitted for a job that only runs when something sends it — an event handler, or work asked
   * for by a request. A sweep always has one.
   */
  cron?: string;
}

/**
 * Marks a method as the handler for a queue.
 *
 * On a method rather than a class, because a module usually owns one or two sweeps and a class
 * per sweep is a file per sweep for no gain. `JobRunner` finds them by walking the providers of
 * the worker's graph, so a handler is wired by being declared — there is no list to keep.
 *
 * The handler is called with the job's data and nothing else. It must be **idempotent**: pg-boss
 * guarantees at-least-once, so a job that has already half-run can run again, and a sweep that
 * deletes what is already gone is the easy case of that.
 */
export const Job = (queue: string, options: Omit<JobDeclaration, 'queue'> = {}): MethodDecorator =>
  SetMetadata(JOB_METADATA, { queue, ...options } satisfies JobDeclaration);
