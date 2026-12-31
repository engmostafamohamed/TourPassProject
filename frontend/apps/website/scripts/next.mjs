/**
 * Starts Next with the one `.env` at the frontend root, for `dev`, `build` and `start`.
 *
 * **Next reads env files from the directory it is invoked in and does not walk up**, so without
 * this the website needed a second `.env` of its own while the three dashboards shared the one at
 * the frontend root — Vite is told where to look (`packages/config/vite/dashboards.ts` sets
 * `envDir` two levels up) and Next has no such setting. Two files is two places to set the same
 * fact, and the fact in question is *where the API is*.
 *
 * Three ways were measured before this one. `loadEnvConfig` from `@next/env` inside
 * `next.config.ts` loads **nothing**: Next has already called it by then and the package caches
 * the first call, so it returns `loadedEnvFiles: []`. `node --env-file-if-exists=` on the command
 * line is refused the moment Next starts its dev server — `next dev` re-launches itself and
 * copies `process.execArgv` into the child's `NODE_OPTIONS`, where that flag is not allowed. And
 * the config cannot set the port at all: `next dev` reads `PORT` from the environment before the
 * config is loaded, which is why the port only works from here.
 *
 * `process.loadEnvFile` does not overwrite a variable that is already set — measured, not assumed
 * — so Docker, CI and a deploy still win over the file. The file is absent in every image
 * (`.dockerignore` excludes it), which is why a missing one is silence rather than an error.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(import.meta.dirname, '../../../.env');
if (existsSync(file)) process.loadEnvFile(file);

// Next's own entry point, which reads the command (`dev`, `build`, `start`) from process.argv.
await import('next/dist/bin/next');
