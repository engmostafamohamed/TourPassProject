import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import base from './base.mjs';
import boundaries from './boundaries.mjs';

/**
 * One flat config for the whole frontend workspace, used by frontend/eslint.config.mjs.
 *
 * It lives here rather than at the workspace root because the plugins below are this
 * package's dependencies, and pnpm only lets this package import them.
 *
 * Paths are relative to the config file that exports this one, so they start at frontend/.
 */
export default [
  {
    ignores: [
      '**/dist/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/*.d.ts',
      // Written by orval from the API contracts and never edited by hand, so our style rules
      // have nothing to say about it. The contract is reviewed; this is its output.
      '**/src/generated/**',
    ],
  },

  ...base,
  ...boundaries,

  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },

  {
    // The three Vite apps: fast refresh only works when a module exports components alone.
    files: ['apps/dashboards/**/*.{ts,tsx}'],
    plugins: { 'react-refresh': reactRefresh },
    rules: {
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  {
    // The website: server components and route handlers run in Node, so both global sets apply.
    files: ['apps/website/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
];
