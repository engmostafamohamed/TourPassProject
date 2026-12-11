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
    include: ['src/**/*.spec.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
