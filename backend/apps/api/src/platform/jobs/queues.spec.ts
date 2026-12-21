import { DOMAIN_EVENT_NAMES, eventQueue } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import {
  ALL_QUEUES,
  DEAD_LETTER_QUEUE,
  DEFAULT_JOBS_SCHEMA,
  JOBS_SCHEMA_PATTERN,
  QUEUE_DEFAULTS,
  SCHEDULED_QUEUES,
  SWEEP_QUEUES,
} from './queues.js';

/**
 * `ALL_QUEUES` is read by two processes that never meet: the deploy step creates what it lists,
 * and the worker refuses to start if it handles anything the list does not hold. A queue missing
 * from it is a job that is never created or never run, and the first symptom is silence.
 */
describe('TP-92: the list of queues', () => {
  it('holds the dead-letter queue, every sweep, every scheduled job and one queue per event', () => {
    expect(ALL_QUEUES).toEqual([
      DEAD_LETTER_QUEUE,
      ...SWEEP_QUEUES,
      ...SCHEDULED_QUEUES,
      ...DOMAIN_EVENT_NAMES.map(eventQueue),
    ]);
  });

  it('keeps the sweeps and the scheduled work apart, because only one kind is load-bearing', () => {
    // A sweep that never runs leaves a table growing; `expire-holds` never running leaves seats
    // blocked on bookings nobody paid for, and no query compensates for that (`TP-76`).
    for (const queue of SCHEDULED_QUEUES) {
      expect(SWEEP_QUEUES as readonly string[]).not.toContain(queue);
    }
  });

  it('names no queue twice', () => {
    expect(new Set(ALL_QUEUES).size).toBe(ALL_QUEUES.length);
  });

  it('puts the dead-letter queue first, because every other queue points at it', () => {
    // `createQueue` resolves the dead letter it is given, so the deploy step has to create this
    // one before any queue that names it.
    expect(ALL_QUEUES[0]).toBe(DEAD_LETTER_QUEUE);
  });

  it('sends a failed job to the dead-letter queue after a bounded number of attempts', () => {
    expect(QUEUE_DEFAULTS.deadLetter).toBe(DEAD_LETTER_QUEUE);
    expect(QUEUE_DEFAULTS.retryLimit).toBeGreaterThan(0);
    expect(QUEUE_DEFAULTS.retryBackoff).toBe(true);

    // Backoff with no ceiling doubles for ever: attempt sixteen would be weeks away. The cap is
    // what keeps "five attempts" meaning roughly an hour.
    expect(QUEUE_DEFAULTS.retryDelayMax).toBeGreaterThan(QUEUE_DEFAULTS.retryDelay);
  });
});

describe('TP-92: the schema pg-boss owns', () => {
  it('is its own schema and not public', () => {
    expect(DEFAULT_JOBS_SCHEMA).not.toBe('public');
    expect(JOBS_SCHEMA_PATTERN.test(DEFAULT_JOBS_SCHEMA)).toBe(true);
  });

  it.each(['pgboss', 'pgboss_test', '_jobs', 'jobs2'])('accepts %s', (name) => {
    expect(JOBS_SCHEMA_PATTERN.test(name)).toBe(true);
  });

  // It is interpolated into SQL as an identifier, which cannot be a bound parameter — so the
  // pattern is the only thing between a configuration mistake and a statement that means
  // something else.
  it.each(['Pgboss', 'pg boss', 'pg-boss', '2jobs', 'public; drop schema public', ''])(
    'refuses %s',
    (name) => {
      expect(JOBS_SCHEMA_PATTERN.test(name)).toBe(false);
    },
  );
});
