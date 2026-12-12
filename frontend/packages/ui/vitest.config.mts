import { defineConfig } from 'vitest/config';

/**
 * The tokens are CSS, so these tests read the stylesheet as text rather than rendering it.
 * What they check is that its names and TypeScript's agree — a mismatch produces
 * `var(--tp-nothing)`, which no browser and no build step reports.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
