import react from '@vitejs/plugin-react';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const require = createRequire(import.meta.url);

/**
 * The website's tests: its own logic, and what its components put in the markup.
 *
 * **There was no rendering coverage here at all until `TP-455`**, and this file said there was
 * — "covered by the Playwright suite, which runs against a real server", a suite that has never
 * existed in any form. That sentence is why nobody looked, and it is why `TP-43` verified a step
 * of the booking flow by rendering it from a running build instead of writing a test.
 *
 * The harness is `@vitejs/plugin-react` and `renderToStaticMarkup`, the same one
 * `apps/dashboards` has had since `TP-272`. The plugin is what compiles `.tsx` here:
 * `tsconfig.json` sets `jsx: "preserve"` because that is what Next.js wants, Vite will not parse
 * that on its own, and overriding it through `esbuild` has no effect since Vitest moved to
 * rolldown. The environment stays `node`: **what these components must get right is what arrives
 * in the HTML** — a label bound to its input, an `<img>` with its dimensions, a price already
 * formatted — and the website renders on the server, so the markup *is* the product.
 *
 * What this cannot test is behaviour: typing, submitting, following a link. That is the
 * Playwright suite `INFRASTRUCTURE.md` and `D29` both plan and nobody has written. The
 * difference from before is that this file no longer claims it is here.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `next-intl` resolves `next/navigation` from its own folder, where pnpm has not put a
      // `next`. Next.js itself does the resolving at build time, so this is a test-only gap and
      // the alias points at the very copy the app depends on.
      'next/navigation': require.resolve('next/navigation'),
    },
  },
  test: {
    include: ['src/**/*.spec.ts', 'src/**/*.spec.tsx'],
    environment: 'node',
    setupFiles: ['./vitest.setup.ts'],
    // Without this `next-intl` is left external, Node resolves its imports itself, and the
    // alias above is never consulted. Inlining it is what puts the package through Vite.
    server: { deps: { inline: ['next-intl'] } },
  },
});
