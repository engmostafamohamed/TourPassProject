// Prisma 7 reads its settings from this file instead of from the schema.
// `prisma/schema/` is a folder, not one file: every module keeps its own
// tables in its own `.prisma` file and Prisma reads them as one schema.

import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 no longer loads .env on its own, and Node can, which saves a dependency.
// backend/.env is the file a developer copies from backend/.env.example; the app may
// add its own. In Docker and in CI the variables are already in the environment.
for (const file of ['../../.env', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,

    // A throwaway database Prisma creates, replays the migrations into and drops again, to work
    // out what a new migration must contain. It is never the development database.
    shadowDatabaseUrl:
      process.env.SHADOW_DATABASE_URL ??
      process.env.DATABASE_URL?.replace(/\/[^/?]+(\?|$)/, '/tourpass_shadow$1'),
  },
});
