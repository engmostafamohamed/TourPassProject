import { defineConfig } from 'vitest/config';

/**
 * Unit tests for the website's own logic — the filters that live in the URL, and anything else
 * that is a function rather than a screen.
 *
 * **Nothing here covers rendering, and nothing anywhere else does either.** This file used to
 * say rendering was "covered by the Playwright suite, which runs against a real server". There
 * is no Playwright suite: no config, no spec, and the library is in no `package.json`. The
 * sentence is why nobody looked.
 *
 * Getting any rendering coverage needs a decision, not a line here. A component spec cannot even
 * import a `.tsx` file today: `tsconfig.json` sets `jsx: "preserve"`, which is what Next.js
 * wants and what Vite will not parse, and overriding it through `esbuild` has no effect since
 * Vitest moved to rolldown — the error says so outright. The ways out are
 * `@vitejs/plugin-react`, or the browser suite that was claimed, and both are **`D29` entries
 * nobody has written**. `TP-43` found this and stopped here rather than adding a library on its
 * own account.
 */
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
  },
});
