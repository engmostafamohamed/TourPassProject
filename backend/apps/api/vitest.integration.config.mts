import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

/**
 * Integration tests: the real app, on a real port, against a real PostgreSQL.
 *
 * Separate from `vitest.config.mts` because these need a database, and a unit suite that needs
 * PostgreSQL is a unit suite nobody runs (`D29`). `pnpm test` stays instant and needs nothing;
 * `pnpm test:int` needs `DATABASE_URL` to point at a migrated database.
 *
 * Not Testcontainers, which `structure.txt` had planned: `backend-ci.yml` already starts a
 * PostgreSQL service and already applies every migration to it, and a developer already has one
 * from `docker compose`. Starting a third would add a dependency to do what two things do
 * already — and `D29` is the register of libraries this repository may add, not a wish list.
 */

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The same `.env` the API reads, so `pnpm test:int` works with no arguments on a machine that
 * can already run `pnpm dev`. In CI the file does not exist and the variables are in the
 * environment, which is why this is a lookup and not a requirement.
 */
for (const file of [join(here, '..', '..', '.env'), join(here, '.env')]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  test: {
    include: ['test/integration/**/*.int-spec.ts'],
    environment: 'node',
    restoreMocks: true,

    // One file at a time. They share one database, and two files inserting customers in parallel
    // would make a failure depend on which of them got there first — the kind of test people
    // learn to re-run rather than read.
    fileParallelism: false,

    // Booting Nest, connecting Prisma and hashing a password with argon2id is slower than a unit
    // test by design: the hash is meant to cost something.
    testTimeout: 30_000,
    hookTimeout: 30_000,

    env: {
      // `development` would serve the Swagger pages and log at a developer's level. `test` is in
      // the env schema for exactly this.
      NODE_ENV: 'test',
      LOG_LEVEL: 'warn',

      // The per-IP sign-in limit, raised out of the way (`TP-93`). Every request in this suite
      // comes from 127.0.0.1, so `D19`'s five-per-IP would refuse the sixth sign-in of the whole
      // run and every file after it. The limit itself is tested in
      // `sign-in-rate-limit.int-spec.ts`, which starts its own app with a small number — the
      // per-**address** limit is the one the rest of the suite has to live with, and does.
      RATE_LIMIT_IP_MAX: '1000',

      // A fixed key, so the suite can exercise two-step sign-in (`TP-54`). It is not a secret:
      // it encrypts nothing but the TOTP secrets these tests create and delete, and a real
      // deployment's key is in that server's own environment and nowhere else.
      //
      // It has to be **here** rather than in `.env`, because CI configures no key at all and the
      // code step cannot be tested without one — and leaving it unset would make the one feature
      // this issue is about the one feature with no integration test.
      SECRET_ENCRYPTION_KEY: 'dG91cnBhc3MgaW50ZWdyYXRpb24gc3VpdGUga2V5ISE=',
    },
  },
});
