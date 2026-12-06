import nest from '@tourpass/config/eslint/nest';

export default [
  // The Prisma client is generated from prisma/schema; it is not ours to lint.
  { ignores: ['src/generated/**'] },
  ...nest,
];
