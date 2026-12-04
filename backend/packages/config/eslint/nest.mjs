import tseslint from 'typescript-eslint';
import base from './base.mjs';

/**
 * Flat config for the NestJS app.
 * Decorators make a few of the base rules noisy, so they are relaxed here and nowhere else.
 */
export default tseslint.config(...base, {
  files: ['**/*.ts'],
  rules: {
    // Nest resolves providers from decorator metadata, so empty constructors with
    // parameter properties and decorator-only classes are normal here.
    '@typescript-eslint/no-extraneous-class': 'off',
    '@typescript-eslint/no-empty-function': ['error', { allow: ['constructors'] }],
  },
});
