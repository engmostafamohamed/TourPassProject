import { defineConfig } from 'vitest/config';

/** Plain functions over numbers and strings: no DOM, no React, so Node is enough. */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
