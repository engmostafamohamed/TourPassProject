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

    // Off here, and nowhere else. `emitDecoratorMetadata` writes a constructor parameter's
    // class into the emitted metadata, and Nest resolves the dependency from it at runtime —
    // `import type` erases the import and the provider cannot be built. The rule cannot see
    // that, so it reports every injected service, and `eslint --fix` would "fix" a working
    // application into one that fails to start. Either the rule or the framework had to go.
    '@typescript-eslint/consistent-type-imports': 'off',
  },
});
