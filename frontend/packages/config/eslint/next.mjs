import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import base from './base.mjs';
import boundaries from './boundaries.mjs';

/**
 * Flat config for the Next.js website.
 * Server components and route handlers run in Node, so both global sets apply.
 */
export default [
  ...base,
  ...boundaries,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
];
