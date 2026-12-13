import { Writable } from 'node:stream';

import { pino } from 'pino';
import { describe, expect, it } from 'vitest';

import { pinoOptions } from './pino.config.js';
import { withRequestId } from './request-context.js';

/** Collects what pino actually wrote, parsed back from the JSON it emits. */
function capture(): { lines: Record<string, unknown>[]; stream: Writable } {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk, _encoding, done) {
      lines.push(JSON.parse(String(chunk)) as Record<string, unknown>);
      done();
    },
  });
  return { lines, stream };
}

function logger(sink: Writable) {
  // `pretty: false`: pino-pretty is a transport in a worker thread, and the point here is the
  // JSON a collector receives, not how a developer sees it.
  return pino(pinoOptions({ level: 'trace', pretty: false }), sink);
}

describe('what the API writes to its logs', () => {
  it('writes JSON with the level as a word, not a number', () => {
    const { lines, stream } = capture();
    logger(stream).info('started');

    expect(lines[0]).toMatchObject({ level: 'info', msg: 'started' });
  });

  it.each([
    ['a password', { password: 'hunter2' }],
    ['a session token', { sessionToken: 'abc.def' }],
    ['a card number', { cardNumber: '4111111111111111' }],
    ['a CVV', { cvv: '123' }],
    ['a passport number', { passportNumber: 'A1234567' }],
    ['an IBAN', { iban: 'EG380019000500000000263180002' }],
    ['a secret', { secret: 'shh' }],
  ])('never writes %s', (_what, payload) => {
    const { lines, stream } = capture();
    logger(stream).info({ user: payload }, 'signed in');

    // The field itself, not a substring search over the whole line. A line carries a
    // thirteen-digit timestamp, and `not.toContain('123')` on a three-digit CVV failed whenever
    // those digits happened to fall next to each other in it — a security test that goes red on
    // the clock teaches everyone to rerun it rather than read it.
    const [field, value] = Object.entries(payload)[0] as [string, string];
    const user = (lines[0] as { user?: Record<string, unknown> }).user ?? {};

    expect(user[field]).toBe('[redacted]');
    expect(user[field]).not.toBe(value);
  });

  it('never writes the Cookie or Authorization header', () => {
    const { lines, stream } = capture();
    logger(stream).warn(
      { req: { headers: { cookie: 'tp_staff=secret-token', authorization: 'Bearer abc' } } },
      'refused',
    );

    const written = JSON.stringify(lines[0]);
    expect(written).not.toContain('secret-token');
    expect(written).not.toContain('Bearer abc');
  });

  it('stamps every line inside a request with its id', () => {
    const { lines, stream } = capture();
    const log = logger(stream);

    withRequestId('req-42', () => {
      log.info('inside');
    });
    log.info('outside');

    expect(lines[0]).toMatchObject({ requestId: 'req-42' });
    expect(lines[1]).not.toHaveProperty('requestId');
  });

  it('keeps the id across awaits, which is the only reason the store exists', async () => {
    const { lines, stream } = capture();
    const log = logger(stream);

    await withRequestId('req-99', async () => {
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 1));
      log.info('after two awaits');
    });

    expect(lines[0]).toMatchObject({ requestId: 'req-99', msg: 'after two awaits' });
  });

  it('writes nothing below the configured level', () => {
    const { lines, stream } = capture();
    pino(pinoOptions({ level: 'warn', pretty: false }), stream).info('chatter');

    expect(lines).toHaveLength(0);
  });
});
