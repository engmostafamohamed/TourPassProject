/**
 * Writes one OpenAPI file per portal into `openapi/`.
 *
 * Run by `pnpm openapi:generate`, and by CI on every pull request that touches the API: CI runs
 * it and fails if the result differs from what is committed, so an endpoint cannot change shape
 * without its contract changing in the same pull request.
 *
 * It reads the built application rather than the source, because the document comes from the
 * module graph that Nest assembles from decorators, and those are compiled away by the time
 * Node sees this file. `pnpm openapi:generate` builds first.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NestFactory } from '@nestjs/core';
import { CONTRACT_PORTALS } from '@tourpass/shared';

import { AppModule } from '../dist/app.module.js';
import { buildDocument, documentForPortal } from '../dist/platform/http/openapi.setup.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = join(HERE, '..');
const OUTPUT_DIR = join(APP_ROOT, 'openapi');

/**
 * The document describes the HTTP surface. Nothing here opens a connection or signs anything —
 * the application is built, not started — so the generator runs where there is no database and
 * no secrets, which is exactly the situation on a contract check.
 *
 * A developer's `.env` is used when there is one. Otherwise these stand in, and they are written
 * to be unmistakable: if a change ever makes the document depend on one of them, the giveaway
 * lands in the committed JSON where a reviewer will see it.
 */
function loadEnvironment(): void {
  for (const file of [join(APP_ROOT, '..', '..', '.env'), join(APP_ROOT, '.env')]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
  process.env.DATABASE_URL ??= 'postgresql://not-used:not-used@127.0.0.1:5432/openapi-generation';
  process.env.SESSION_SECRET ??= 'openapi-generation-only-never-signs-anything';
}

/** Two spaces and a trailing newline: what git diffs well and Prettier leaves alone. */
const asJson = (document: unknown): string => `${JSON.stringify(document, null, 2)}\n`;

async function main(): Promise<void> {
  loadEnvironment();

  // Created, never initialised: `app.init()` is what runs `onModuleInit`, and that is where the
  // database connection would be opened. The module graph alone is all Swagger reads.
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  const whole = buildDocument(app);

  await mkdir(OUTPUT_DIR, { recursive: true });

  let written = 0;
  for (const portal of CONTRACT_PORTALS) {
    const document = documentForPortal(whole, portal);
    const file = join(OUTPUT_DIR, `${portal}.json`);
    const next = asJson(document);
    const current = await readFile(file, 'utf8').catch(() => '');

    if (current !== next) {
      await writeFile(file, next, 'utf8');
      written += 1;
    }

    const paths = Object.keys(document.paths).length;
    const schemas = Object.keys(document.components?.schemas ?? {}).length;
    console.log(
      `${portal.padEnd(8)} ${String(paths).padStart(3)} paths, ${String(schemas).padStart(3)} schemas` +
        (current === next ? '' : '   written'),
    );
  }

  console.log(
    written === 0 ? '\nEvery contract was already up to date.' : `\n${written} contract(s) written.`,
  );
  await app.close();
}

await main();
