import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * The dashboards' tests.
 *
 * **This app had no tests at all until `TP-85`**, which is how `apiUrlFor` came to ship a
 * `http://localhost:4000` fallback that would have made every deployed dashboard call the
 * visitor's own machine. There was nowhere for a test of it to live.
 *
 * `TP-272` added the first screens, so `.spec.tsx` is included and the React plugin is here to
 * compile it. The environment stays `node` and the screens are rendered with
 * `renderToStaticMarkup` — **what a sign-in form must get right is what arrives in the markup**:
 * a label bound to its input, `dir` and `lang`, a real sentence rather than a translation key.
 * None of that needs a DOM, and `jsdom` is a library `D29` does not name.
 *
 * What this cannot test is behaviour — typing, submitting, the redirect afterwards. That is the
 * Playwright suite `INFRASTRUCTURE.md` and `D29` both plan and nobody has written yet; the same
 * sentence used to sit in `apps/website`'s config claiming it already existed, which is why
 * nobody looked.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.spec.ts', 'src/**/*.spec.tsx'],
    environment: 'node',
  },
});
