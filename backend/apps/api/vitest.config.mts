import { defineConfig } from 'vitest/config';

/**
 * Unit tests live beside the code they test, as `<file>.spec.ts`.
 *
 * `tsconfig.build.json` already excludes them, so none of this reaches `dist`. Tests that need
 * a database are `.int-spec.ts` and are not run here — they need a container, and a unit suite
 * that needs PostgreSQL is a unit suite nobody runs.
 */
export default defineConfig({
  test: {
    // Also `test/**`, for the specs that guard a fixture rather than a function —
    // `test/golden/` holds the prototype's prices and has no code of its own yet.
    // `.mts` too: the seed is an ES module Node runs from source, so its specs are .spec.mts
    // and were silently outside the run until TP-33 added one.
    include: ['src/**/*.spec.ts', 'src/**/*.spec.mts', 'test/**/*.spec.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
