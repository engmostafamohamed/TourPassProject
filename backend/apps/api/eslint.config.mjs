import nest from '@tourpass/config/eslint/nest';

export default [
  // The Prisma client is generated from prisma/schema; it is not ours to lint.
  { ignores: ['src/generated/**'] },

  ...nest,

  {
    // The seed is a command, not a server. Printing what it loaded is the whole point of
    // running it, and its counts are the task's acceptance test, so they go to stdout.
    files: ['src/seed/**/*.mts'],
    rules: { 'no-console': 'off' },
  },
];
