import { DOMAIN_EVENT_NAMES, eventQueue } from '@tourpass/shared';

/**
 * Every queue this product has, and how a job on it behaves when it fails.
 *
 * One list, because two things need it and they run in different processes: the deploy step
 * creates the queues (`scripts/deploy-queues.mts`), and the worker subscribes to them. A queue
 * that exists in one and not the other is a job that is either never created or never run, and
 * nothing would say so until a deployed server went quiet.
 *
 * **Both live in the deploy step, beside `prisma migrate deploy`, and run as the schema owner**
 * (`D16`). Installing pg-boss's schema is unambiguously DDL — a dozen tables and several
 * functions — and the application's own database user has no schema rights at all, which is why
 * the API and the worker run with `migrate: false` and refuse to start until the step has run.
 *
 * *Creating a queue* is a weaker case and worth stating accurately, because the obvious guess is
 * wrong: pg-boss's `create_queue` is an `INSERT … ON CONFLICT DO NOTHING` into its own `queue`
 * table, and only writes `CREATE TABLE … ATTACH PARTITION` for a queue asked for with
 * `partition: true` — which none of ours is. It is in the deploy step anyway, for three reasons
 * that do not depend on that: the schema install has to be there regardless and the list belongs
 * beside it; a queue created by whichever instance boots first hides a deploy that skipped the
 * step; and a queue that is given a partition later becomes DDL without anything moving.
 */

/**
 * The PostgreSQL schema pg-boss owns, and what a usable name for it is.
 *
 * Its own schema and never `public`: pg-boss creates about a dozen tables and several functions,
 * and keeping them beside ours makes `\dt` useless and a careless `DROP SCHEMA` dangerous.
 *
 * It is interpolated into SQL as an identifier — an identifier cannot be a bound parameter —
 * which is why the pattern is here rather than being checked twice in two spellings. Both
 * readers use it: `env.schema.ts` refuses to start the app on anything else, and
 * `scripts/deploy-queues.mts` refuses to install into it.
 */
export const DEFAULT_JOBS_SCHEMA = 'pgboss';
export const JOBS_SCHEMA_PATTERN = /^[a-z_][a-z0-9_]*$/;

/** Where a job goes when it has failed every attempt it is allowed. */
export const DEAD_LETTER_QUEUE = 'dead-letter';

/**
 * What every queue gets unless it says otherwise.
 *
 * Exponential backoff rather than a fixed delay, because the usual reason a job fails is that
 * something it needs is briefly unavailable — a mail provider, Paymob, the database under load —
 * and retrying a broken thing every five seconds is how a small outage becomes a large one.
 * `2 ** n` with jitter spreads a thundering herd; pg-boss computes the jitter itself.
 *
 * Five attempts over roughly an hour, then the dead-letter queue. A job that has failed five
 * times with an hour between the last two is not going to succeed on the sixth: it needs a
 * person.
 */
export const QUEUE_DEFAULTS = {
  retryLimit: 5,
  retryDelay: 10,
  retryBackoff: true,
  retryDelayMax: 3600,
  deadLetter: DEAD_LETTER_QUEUE,
} as const;

/**
 * The scheduled sweeps.
 *
 * Each one deletes rows that no longer mean anything. **None of them is load-bearing**: every
 * window they tidy is already enforced by the query that reads it, which is why the product has
 * been correct without them (`D19`, `TP-93`, `D13`). What they buy is a table that does not grow
 * for the life of the product.
 */
export const SWEEP_QUEUES = [
  'expire-sessions',
  'expire-idempotency-keys',
  'expire-sign-in-attempts',
  'expire-quotes',
] as const;

export type SweepQueue = (typeof SWEEP_QUEUES)[number];

/**
 * The scheduled jobs that do the product's own work rather than tidying up after it.
 *
 * The difference from a sweep is worth the second list: **these are load-bearing.** If
 * `expire-holds` does not run, seats stay blocked on bookings nobody paid for and the programme
 * sells out to nobody — there is no query that compensates, the way the sign-in window and the
 * idempotency TTL compensate for their sweeps never running. So this list is the one to look at
 * first when something is wrong, and `worker.module.spec.ts` asserts every entry has a handler.
 */
export const SCHEDULED_QUEUES = [
  'expire-holds',
  'roll-departure-horizon',
  'dispatch-outbox',
  'send-balance-reminders',
  'submit-invoices',
  'offer-waitlist-seats',
  'reconcile-payments',
] as const;

export type ScheduledQueue = (typeof SCHEDULED_QUEUES)[number];

/**
 * Every queue, in the order a reader wants them: the dead-letter queue first, since everything
 * else points at it, then the sweeps, then the scheduled work, then one queue per event.
 *
 * The dead-letter queue has **no dead letter of its own**. A dead letter for the dead letter is
 * a loop, and there is nowhere further to send a job that has already been given up on.
 */
export const ALL_QUEUES: readonly string[] = [
  DEAD_LETTER_QUEUE,
  ...SWEEP_QUEUES,
  ...SCHEDULED_QUEUES,
  ...DOMAIN_EVENT_NAMES.map(eventQueue),
];
