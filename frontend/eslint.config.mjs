import frontend from '@tourpass/config/eslint/frontend';

/**
 * The whole workspace in one pass, because `pnpm lint` is `eslint .` from here.
 *
 * **A package's own `eslint.config.mjs` is not read by this run**, and that was worth finding
 * out: `packages/api-client` has carried a `no-console: off` for its generation scripts since
 * `TP-272` and the warning went on being reported, because a flat config is chosen by where
 * ESLint is started and not by which folder a file sits in. The exception belongs here as well,
 * for the reason the backend gives it (`TP-92`): a command that writes files says what it wrote,
 * and a CI log is the only place anybody reads it.
 */
export default [
  ...frontend,
  {
    // These are Node scripts, not browser code: `apps/website/scripts/next.mjs` reads the
    // frontend's one .env through `process.loadEnvFile` before Next starts. The website's own
    // block in @tourpass/config matches `*.{ts,tsx}` only, so without this `process` is
    // reported as undefined in a file whose whole job is to read the environment.
    files: ['packages/*/scripts/**/*.mjs', 'apps/*/scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly' } },
    rules: { 'no-console': 'off' },
  },
];
