import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Every app whose **browser** calls the API is in `ALLOWED_ORIGINS` (`TP-85`, `TP-40`).
 *
 * This is a text guard for the same reason `photos.spec.mts` and `env-list.spec.ts` are: the rule
 * lives in a compose file and an example file, outside anything a type or a test of the
 * application itself can see. And the fault it guards is invisible everywhere else — a missing
 * origin answers the preflight `204` with no `Access-Control-Allow-Origin`, so **the browser** is
 * the only thing that refuses it. Every unit test, every integration test and every `curl` passes,
 * which is exactly how the website came to be left off: it was true for a month that nothing on it
 * called the API from a browser, and the contact form is the first thing that does (`UC-W08`).
 *
 * It does not check the production list's hostnames against anything — they are `SITE_DOMAIN` and
 * there is no second place to compare them with. What it checks is that the four apps appear in
 * the two files a developer actually runs from.
 */

/** `process.cwd()` is `backend/apps/api`, the way `env-list.spec.ts` finds `turbo.json`. */
const ROOT = join(process.cwd(), '../../..');

function read(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8').replace(/\r/gu, '');
}

/** The one `ALLOWED_ORIGINS` line of a file, example lines included. */
function allowedOriginsIn(path: string): string {
  const line = read(path)
    .split('\n')
    .find((text) => text.includes('ALLOWED_ORIGINS') && text.includes('http'));

  expect(line, `${path} names no ALLOWED_ORIGINS with an origin in it`).toBeDefined();

  return line ?? '';
}

describe('ALLOWED_ORIGINS names every app that calls from a browser', () => {
  it.each([
    ['the website', 'WEBSITE_PORT:-3000'],
    ['the client dashboard', 'CLIENT_PORT:-5173'],
    ['the agent dashboard', 'AGENT_PORT:-5174'],
    ['the admin dashboard', 'ADMIN_PORT:-5175'],
  ])('the development stack lets %s in', (_what, port) => {
    expect(allowedOriginsIn('infra/compose/compose.dev.yml')).toContain(port);
  });

  it.each([
    ['the website', 'https://${SITE_DOMAIN}'],
    ['the client dashboard', 'https://app.${SITE_DOMAIN}'],
    ['the agent dashboard', 'https://partners.${SITE_DOMAIN}'],
    ['the admin dashboard', 'https://admin.${SITE_DOMAIN}'],
  ])('a deployed stack lets %s in', (_what, origin) => {
    expect(allowedOriginsIn('infra/compose/compose.prod.yml')).toContain(origin);
  });

  it.each(['3000', '5173', '5174', '5175'])('the example a clone copies names port %s', (port) => {
    // `INFRASTRUCTURE.md` tells a developer to copy this file, so an origin missing from it is a
    // form that works in the Docker stack and fails on the host.
    expect(allowedOriginsIn('backend/.env.example')).toContain(`http://localhost:${port}`);
  });
});
