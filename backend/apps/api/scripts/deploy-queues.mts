/**
 * Installs pg-boss's schema and creates every queue this product has.
 *
 *   pnpm jobs:deploy
 *
 * Run by `pnpm db:deploy`, in the same step and as the same database user as
 * `prisma migrate deploy`, for the reason `D16` gives: **installing pg-boss's schema is DDL** —
 * a dozen tables and several functions — and the application's own database user has no schema
 * rights at all. So the API and the worker both run with `migrate: false`, and with no install
 * they refuse to start, by design, naming what is missing.
 *
 * Creating the queues is here too, and `queues.ts` says why. It is worth not overstating: that
 * part is an `INSERT`, not DDL, unless a queue asks to be partitioned.
 *
 * It is safe to run again. The schema install is pg-boss's own versioned migration, `create_queue`
 * ends in `ON CONFLICT DO NOTHING`, and the `updateQueue` after it is what makes a changed
 * `QUEUE_DEFAULTS` actually reach a queue that already exists — without it, editing the retry
 * policy would change nothing on any environment that had deployed once.
 */
import { existsSync } from 'node:fs';

import { PgBoss } from 'pg-boss';

import {
  ALL_QUEUES,
  DEAD_LETTER_QUEUE,
  DEFAULT_JOBS_SCHEMA,
  JOBS_SCHEMA_PATTERN,
  QUEUE_DEFAULTS,
} from '../src/platform/jobs/queues.ts';

// The same two files the seed reads, in the same order, so one `.env` serves both. On a server
// the variables come from the environment and neither file exists, which is why this is a check
// and not a requirement.
for (const file of ['../../.env', '.env']) if (existsSync(file)) process.loadEnvFile(file);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  fail('DATABASE_URL is not set. It must be the migration user’s, not the application’s (D16).');
}

const schema = process.env.JOBS_SCHEMA ?? DEFAULT_JOBS_SCHEMA;
if (!JOBS_SCHEMA_PATTERN.test(schema)) {
  fail(`JOBS_SCHEMA must be a plain lower-case SQL identifier; it is "${schema}".`);
}

const boss = new PgBoss({
  connectionString,
  schema,
  // The only place in the product where this is true. Everything else runs with `migrate: false`.
  migrate: true,
  // Nothing is consumed or maintained here: this process installs and leaves. `supervise` would
  // start the maintenance loop and `schedule` the cron timer, and a one-off container that holds
  // either of them is a container that does not exit.
  supervise: false,
  schedule: false,
});

boss.on('error', (error: unknown) => {
  console.error('[jobs:deploy] pg-boss reported an error:', error);
});

await boss.start();
console.log(`[jobs:deploy] pg-boss schema "${schema}" is installed and up to date.`);

// The dead-letter queue has no dead letter of its own: there is nowhere further to send a job
// that has already been given up on, and pg-boss refuses a queue that names itself anyway.
const { deadLetter, ...policy } = QUEUE_DEFAULTS;

for (const queue of ALL_QUEUES) {
  const isDeadLetter = queue === DEAD_LETTER_QUEUE;

  await boss.createQueue(queue, isDeadLetter ? policy : { ...policy, deadLetter });

  // `updateQueue` changes only the keys it is given, so "no dead letter" has to be said rather
  // than left out — `null` is pg-boss's own word for it.
  await boss.updateQueue(queue, { ...policy, deadLetter: isDeadLetter ? null : deadLetter });
  console.log(`[jobs:deploy] ${queue}`);
}

await boss.stop({ graceful: false, close: true });
console.log(`[jobs:deploy] ${String(ALL_QUEUES.length)} queues ready.`);

function fail(message: string): never {
  console.error(`[jobs:deploy] ${message}`);
  process.exit(1);
}
