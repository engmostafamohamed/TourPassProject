import frontend from '@tourpass/config/eslint/frontend';

export default [
  ...frontend,
  {
    // Generation scripts are commands, not application code: telling the developer which
    // portals were written is the point of running them.
    files: ['scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
];
