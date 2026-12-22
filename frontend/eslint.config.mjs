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
    files: ['packages/*/scripts/**/*.mjs', 'apps/*/scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
];
