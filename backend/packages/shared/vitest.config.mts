import { defineConfig } from 'vitest/config';

/** Unit tests live beside the code they test, as `<file>.spec.ts`. */
export default defineConfig({
  test: { include: ['src/**/*.spec.ts'], environment: 'node', restoreMocks: true },
});
