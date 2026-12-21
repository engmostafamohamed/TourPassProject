import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';

import { Job, JOB_METADATA, type JobDeclaration } from './job.decorator.js';

class Sweeps {
  @Job('expire-sessions', { cron: '20 3 * * *' })
  scheduled(): Promise<void> {
    return Promise.resolve();
  }

  @Job('event.BookingConfirmed')
  onlyWhenSent(): Promise<void> {
    return Promise.resolve();
  }

  undecorated(): Promise<void> {
    return Promise.resolve();
  }
}

const reflector = new Reflector();
const read = (method: unknown): JobDeclaration | undefined =>
  reflector.get<JobDeclaration | undefined, string>(JOB_METADATA, method as () => unknown);

describe('TP-92: @Job', () => {
  it('records the queue and the cron where JobRunner reads them', () => {
    expect(read(new Sweeps().scheduled)).toEqual({
      queue: 'expire-sessions',
      cron: '20 3 * * *',
    });
  });

  it('leaves the cron out for a job that only runs when something sends it', () => {
    expect(read(new Sweeps().onlyWhenSent)).toEqual({ queue: 'event.BookingConfirmed' });
  });

  it('marks nothing on a method that does not ask', () => {
    expect(read(new Sweeps().undecorated)).toBeUndefined();
  });
});
