import { defineConfig } from 'vitest/config';

/**
 * Unit tests for the website's own logic — the filters that live in the URL, and anything
 * else that is a function rather than a screen. Rendering is covered by the Playwright suite,
 * which runs against a real server.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
