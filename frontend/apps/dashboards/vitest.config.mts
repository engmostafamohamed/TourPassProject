import { defineConfig } from 'vitest/config';

/**
 * Unit tests for the dashboards' own logic — anything that is a function rather than a screen.
 *
 * **This app had no tests at all until `TP-85`**, which is how `apiUrlFor` came to ship a
 * `http://localhost:4000` fallback that would have made every deployed dashboard call the
 * visitor's own machine. There was nowhere for a test of it to live.
 *
 * Rendering is covered by the Playwright suite, which runs against a real server, so this stays
 * on `node` and needs no DOM: `apiUrlFor` takes the hostname as an argument precisely so it can
 * be asked a question without one.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
