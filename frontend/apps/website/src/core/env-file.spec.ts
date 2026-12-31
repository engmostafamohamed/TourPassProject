import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The website reads the one `.env` at the frontend root, and keeps none of its own.
 *
 * **Next reads env files from the directory it is invoked in and does not walk up**, so this app
 * kept a second `.env` for a month while the three dashboards shared the one at the frontend
 * root — Vite is told where to look and Next has no such setting. Two files is two places to set
 * the same fact, and the fact is *where the API is*: `NEXT_PUBLIC_API_URL` lived in a file no
 * other app read, under a different name from the dashboards' `VITE_API_ORIGIN`.
 *
 * `scripts/next.mjs` is what closes that, and nothing in the type system or in a build can see
 * it: the scripts could go back to a bare `next dev` tomorrow, every test would pass, and the
 * website would silently read no env file at all — the API address would fall back to
 * `localhost:4000` and the dev port to 3000, both of which look like a working default until
 * somebody moves one. So the rule is checked here, as text, the way `env-list.spec.ts` and
 * `allowed-origins.spec.ts` check the backend's.
 */

const app = join(__dirname, '../..');
const frontend = join(app, '../..');

const scripts = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8')).scripts as Record<string, string>;
const launcher = readFileSync(join(app, 'scripts/next.mjs'), 'utf8');

describe('the website reads the frontend root .env', () => {
  // Each of the three needs it for a different reason: `dev` for the port and the address,
  // `build` because NEXT_PUBLIC_* is inlined into the client bundle as it compiles, and
  // `start` because it serves that build on PORT.
  it.each(['dev', 'build', 'start'])('starts `%s` through the launcher', (name) => {
    expect(scripts[name]).toBe(`node scripts/next.mjs ${name}`);
  });

  it('points the launcher at the frontend root, two levels above this app', () => {
    expect(launcher).toContain("resolve(import.meta.dirname, '../../../.env')");
    expect(launcher).toContain('process.loadEnvFile(file)');
  });

  it('hands over to Next itself rather than reimplementing it', () => {
    expect(launcher).toContain("await import('next/dist/bin/next')");
  });

  // A file here would be read *instead of* the root one, which is the state this undoes.
  it.each(['.env', '.env.example', '.env.local', '.env.development'])('keeps no %s of its own', (name) => {
    expect(existsSync(join(app, name))).toBe(false);
  });

  it('is the file the frontend example documents', () => {
    const example = readFileSync(join(frontend, '.env.example'), 'utf8');
    expect(example).toContain('NEXT_PUBLIC_API_URL=');
    expect(example).toContain('VITE_API_ORIGIN=');
    expect(example).toContain('scripts/next.mjs');
  });
});
