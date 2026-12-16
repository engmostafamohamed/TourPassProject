import { describe, expect, it } from 'vitest';

import { readEnv } from './env.schema.js';

/**
 * `ALLOWED_ORIGINS`, added with `TP-85`.
 *
 * It is tested here and not left to the deploy because its failure mode is the worst kind: a
 * wrong value does nothing at all on the server — every test passes, `/health` is green, the API
 * answers curl — and then a browser silently refuses every call the dashboards make. The list is
 * written by hand into a server's environment, which is precisely where a stray trailing slash
 * or a path survives unnoticed.
 */
const base = {
  DATABASE_URL: 'postgresql://tourpass:tourpass@localhost:5432/tourpass',
  SESSION_SECRET: 'x'.repeat(32),
};

describe('ALLOWED_ORIGINS (TP-85)', () => {
  it('TP-85 is an empty list when unset, which means same-origin only', () => {
    expect(readEnv({ ...base }).ALLOWED_ORIGINS).toEqual([]);
  });

  it('TP-85 splits a comma-separated list and trims the spaces around each entry', () => {
    const env = readEnv({
      ...base,
      ALLOWED_ORIGINS: 'https://app.tourpass.com, https://admin.tourpass.com',
    });

    expect(env.ALLOWED_ORIGINS).toEqual(['https://app.tourpass.com', 'https://admin.tourpass.com']);
  });

  it('TP-85 keeps a port, because every dashboard in development has one', () => {
    expect(readEnv({ ...base, ALLOWED_ORIGINS: 'http://localhost:5173' }).ALLOWED_ORIGINS).toEqual([
      'http://localhost:5173',
    ]);
  });

  it('TP-85 ignores an empty entry rather than allowing an empty origin', () => {
    expect(readEnv({ ...base, ALLOWED_ORIGINS: 'https://app.tourpass.com,,' }).ALLOWED_ORIGINS).toEqual([
      'https://app.tourpass.com',
    ]);
  });

  // A browser sends `Origin: https://app.tourpass.com` — scheme and host, never a path and never
  // a trailing slash. An entry carrying either never matches anything, and nothing says so.
  it.each([
    ['a trailing slash', 'https://app.tourpass.com/'],
    ['a path', 'https://app.tourpass.com/signin'],
    ['no scheme', 'app.tourpass.com'],
  ])('TP-85 refuses %s, naming what an origin looks like', (_what, value) => {
    expect(() => readEnv({ ...base, ALLOWED_ORIGINS: value })).toThrowError(/scheme and host only, no path/);
  });
});
