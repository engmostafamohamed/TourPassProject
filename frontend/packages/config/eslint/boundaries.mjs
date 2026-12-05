/**
 * The rules that keep an app's features from growing into each other
 * (INFRASTRUCTURE.md §6.4, frontend/apps/README.md).
 *
 * The shape they enforce: inside your own feature use relative imports; anything outside it
 * is reached as '@/...', and another feature only through its index — '@/features/bookings',
 * never '@/features/bookings/api'.
 *
 * Plain ESLint, no plugin: these patterns are all it takes, and D29 does not let a library in
 * without a reason.
 */
const message = {
  feature:
    'Import a feature through its index: @/features/<name>. Reaching into its files ties you to how it is built today.',
  escape:
    "A file in a feature may use relative imports inside that feature only. Anything outside it is '@/…' — and another feature only through its index.",
  app: 'Apps do not import each other. Move what is shared to packages/, or link to the other app with a plain URL.',
  portal:
    "Import your own portal's client from @tourpass/api-client. An app never sees another portal's endpoints (D6).",
};

export default [
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features/*/*'], message: message.feature },
            { group: ['**/apps/*/src/**'], message: message.app },
            { group: ['@tourpass/api-client/generated/*'], message: message.portal },
          ],
        },
      ],
    },
  },
  {
    // Only files that live inside a feature: climbing two levels up leaves it.
    files: ['**/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../../*', '../../**'], message: message.escape },
            { group: ['@/features/*/*'], message: message.feature },
            { group: ['**/apps/*/src/**'], message: message.app },
            { group: ['@tourpass/api-client/generated/*'], message: message.portal },
          ],
        },
      ],
    },
  },
];
