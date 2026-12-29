import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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
  DATABASE_URL: 'postgresql://a-user:a-password@db.test:5432/tourpass',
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

describe('choosing a payment gateway', () => {
  /**
   * `D28`'s own words: "`FakeGateway` must never be selectable in production. The env schema
   * rejects it when the environment is production and the application **refuses to start**,
   * rather than quietly accepting fake payments."
   *
   * It is the one rule in that decision with a number attached to it — a production API on the
   * fake takes every booking and no money.
   */
  it('TP-100 refuses the fake gateway in production', () => {
    expect(() => readEnv({ ...base, NODE_ENV: 'production', PAYMENT_GATEWAY: 'fake' })).toThrowError(
      /PAYMENT_GATEWAY must not be `fake` in production/,
    );
  });

  it('TP-100 refuses it even when nobody chose one, because fake is the default', () => {
    // The dangerous case: a production deployment that simply never set the variable.
    expect(() => readEnv({ ...base, NODE_ENV: 'production' })).toThrowError(/PAYMENT_GATEWAY/);
  });

  it('TP-100 allows the fake outside production', () => {
    expect(readEnv({ ...base, NODE_ENV: 'development' }).PAYMENT_GATEWAY).toBe('fake');
    expect(readEnv({ ...base, NODE_ENV: 'test', PAYMENT_GATEWAY: 'fake' }).PAYMENT_GATEWAY).toBe('fake');
  });

  it('TP-100 demands every Paymob secret before it will start', () => {
    // At startup, not on the first booking somebody tries to pay for.
    expect(() => readEnv({ ...base, PAYMENT_GATEWAY: 'paymob' })).toThrowError(/PAYMOB_SECRET_KEY/);
  });

  it('TP-100 demands an integration id, since without one Paymob offers no way to pay', () => {
    expect(() =>
      readEnv({
        ...base,
        PAYMENT_GATEWAY: 'paymob',
        PAYMOB_SECRET_KEY: 'sk_test_x',
        PAYMOB_PUBLIC_KEY: 'pk_test_x',
        PAYMOB_HMAC_SECRET: 'hmac-secret',
      }),
    ).toThrowError(/PAYMOB_INTEGRATION_IDS/);
  });

  it('TP-100 accepts a complete Paymob configuration, in production too', () => {
    const env = readEnv({
      ...base,
      NODE_ENV: 'production',
      PAYMENT_GATEWAY: 'paymob',
      PAYMOB_SECRET_KEY: 'sk_live_x',
      PAYMOB_PUBLIC_KEY: 'pk_live_x',
      PAYMOB_HMAC_SECRET: 'hmac-secret',
      PAYMOB_INTEGRATION_IDS: '1256, 1257',
      // This test called itself complete while leaving out the one thing a payment
      // configuration cannot work without: the address Paymob is told to call back on. It
      // passed because the schema defaulted that to this machine. See the describe below.
      PUBLIC_API_URL: 'https://api.tourpass.com',
      PUBLIC_WEBSITE_URL: 'https://tourpass.com',
      PUBLIC_APP_URL: 'https://app.tourpass.com',
      PUBLIC_ADMIN_URL: 'https://admin.tourpass.com',
    });

    expect(env.PAYMENT_GATEWAY).toBe('paymob');
    expect(env.PAYMOB_INTEGRATION_IDS).toEqual([1256, 1257]);
  });

  it('TP-100 refuses an integration id that is not a number', () => {
    expect(() =>
      readEnv({
        ...base,
        PAYMENT_GATEWAY: 'paymob',
        PAYMOB_SECRET_KEY: 'sk_test_x',
        PAYMOB_PUBLIC_KEY: 'pk_test_x',
        PAYMOB_HMAC_SECRET: 'hmac-secret',
        PAYMOB_INTEGRATION_IDS: 'card',
      }),
    ).toThrowError(/PAYMOB_INTEGRATION_IDS/);
  });

  it('TP-100 defaults to the Egyptian host, which serves test and live alike', () => {
    expect(readEnv(base).PAYMOB_BASE_URL).toBe('https://accept.paymob.com');
  });
});

/**
 * `backend/.env.example` is the file the README and `docs/INFRASTRUCTURE.md` both tell a
 * developer to copy, and nothing had ever checked that copying it produces a configuration this
 * schema accepts. `TP-93` added the first variable that would have broken it: a blank
 * `RATE_LIMIT_IP_MAX=` coerces to `0`, which fails `.min(1)`, so a fresh clone would have
 * refused to start — while every test, including the ones for the new limit, stayed green.
 *
 * The rule is the one that cannot be got wrong by hand: **a blank line must behave the same as
 * no line at all.** A secret the developer has to supply (`DATABASE_URL`, `SESSION_SECRET`) is
 * refused either way, which is right. A variable with a default must not be *destroyed* by the
 * blank that documents it. Nothing is listed here — both cases are read off the schema.
 */
/**
 * The two addresses the outside world reaches us at.
 *
 * Both defaulted to this machine and neither was named in `backend/.env.example`, in
 * `compose.prod.yml` or in either deployment example, so "unset" was the deployed state and
 * nothing anywhere said so. What that bought: Paymob is handed
 * `http://localhost:4000/api/v1/webhooks/paymob` as its callback, so it calls the machine it is
 * running on, the webhook never arrives, and a held booking is confirmed *only* by a payment
 * event (`D31 §2`) — while the customer who has just paid is redirected to
 * `http://localhost:3000`, a dead page on their own computer.
 *
 * Tested by value rather than by presence, which is the stronger of the two: it catches the
 * variable nobody set *and* the deploy that copied an example without editing it.
 */
describe('the public addresses in production', () => {
  // Production refuses the fake gateway (above), so a production environment that is otherwise
  // valid has to name a real one. Without this every test here would pass for the wrong reason.
  const inProduction = {
    ...base,
    NODE_ENV: 'production',
    PAYMENT_GATEWAY: 'paymob',
    PAYMOB_SECRET_KEY: 'sk_test_x',
    PAYMOB_PUBLIC_KEY: 'pk_test_x',
    PAYMOB_HMAC_SECRET: 'hmac-secret',
    PAYMOB_INTEGRATION_IDS: '1',
  };

  const deployed = {
    PUBLIC_API_URL: 'https://api.tourpass.com',
    PUBLIC_WEBSITE_URL: 'https://tourpass.com',
    PUBLIC_APP_URL: 'https://app.tourpass.com',
    PUBLIC_ADMIN_URL: 'https://admin.tourpass.com',
  };

  it('refuses to start when neither was set, which is what production was', () => {
    expect(() => readEnv(inProduction)).toThrowError(/PUBLIC_API_URL .* which is this machine/s);
  });

  it.each([
    ['localhost', 'http://localhost:4000'],
    ['127.0.0.1', 'http://127.0.0.1:4000'],
    ['0.0.0.0', 'http://0.0.0.0:4000'],
    ['an IPv6 loopback', 'http://[::1]:4000'],
  ])('refuses PUBLIC_API_URL at %s', (_name, url) => {
    expect(() => readEnv({ ...inProduction, ...deployed, PUBLIC_API_URL: url })).toThrowError(
      /PUBLIC_API_URL/,
    );
  });

  it('refuses PUBLIC_WEBSITE_URL at this machine, so a payer is never sent to their own computer', () => {
    expect(() =>
      readEnv({ ...inProduction, ...deployed, PUBLIC_WEBSITE_URL: 'http://localhost:3000' }),
    ).toThrowError(/PUBLIC_WEBSITE_URL/);
  });

  it('refuses PUBLIC_APP_URL at this machine, since an email is read somewhere else (TP-53)', () => {
    // The worst of the three to get wrong: a payer notices a dead page immediately, while a link
    // to `localhost` inside a confirmation works perfectly for whoever deployed it and for nobody
    // who receives one.
    expect(() =>
      readEnv({ ...inProduction, ...deployed, PUBLIC_APP_URL: 'http://localhost:5173' }),
    ).toThrowError(/PUBLIC_APP_URL/);
  });

  it('refuses PUBLIC_ADMIN_URL at this machine, because the owner reads that alert elsewhere (TP-54)', () => {
    expect(() =>
      readEnv({ ...inProduction, ...deployed, PUBLIC_ADMIN_URL: 'http://localhost:5175' }),
    ).toThrowError(/PUBLIC_ADMIN_URL/);
  });

  it('says which variable is wrong and what a real one looks like', () => {
    expect(() => readEnv(inProduction)).toThrowError(/e\.g\. https:\/\/api\.tourpass\.com/);
  });

  it('accepts real hostnames, a port and a path included', () => {
    const env = readEnv({
      ...inProduction,
      PUBLIC_API_URL: 'https://api.staging.tourpass.com:8443',
      PUBLIC_WEBSITE_URL: 'https://staging.tourpass.com',
      PUBLIC_APP_URL: 'https://app.staging.tourpass.com',
      PUBLIC_ADMIN_URL: 'https://admin.staging.tourpass.com',
    });

    expect(env.PUBLIC_API_URL).toBe('https://api.staging.tourpass.com:8443');
  });

  it('leaves a developer alone: outside production the defaults are this machine, and that is right', () => {
    const env = readEnv({ ...base, NODE_ENV: 'development' });

    expect(env.PUBLIC_API_URL).toBe('http://localhost:4000');
    expect(env.PUBLIC_WEBSITE_URL).toBe('http://localhost:3000');
    expect(env.PUBLIC_APP_URL).toBe('http://localhost:5173');
    expect(env.PUBLIC_ADMIN_URL).toBe('http://localhost:5175');
  });
});

describe('TP-93: backend/.env.example can be copied as it is', () => {
  const example = readFileSync(join(process.cwd(), '..', '..', '.env.example'), 'utf8');

  const blankKeys = example
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.endsWith('=') && !line.startsWith('#'))
    .map((line) => line.slice(0, -1));

  it('leaves at least one variable blank, so the check below has something to check', () => {
    expect(blankKeys.length).toBeGreaterThan(0);
  });

  it.each(blankKeys)('TP-93 a blank %s means the same as an absent one', (key) => {
    const absent = accepts({ ...base, [key]: undefined });
    const blank = accepts({ ...base, [key]: '' });

    expect(blank, `\`${key}=\` is refused while omitting it is accepted`).toBe(absent);
  });
});

function accepts(source: Record<string, string | undefined>): boolean {
  try {
    readEnv(source);
    return true;
  } catch {
    return false;
  }
}
