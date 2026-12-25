import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Every variable this application reads reaches the process that runs it.
 *
 * Turbo hands a task only the variables its `env` list names and strips the rest, so a
 * variable `compose.dev.yml` sets with care can still be missing inside the application, with
 * nothing anywhere saying so. It has happened twice. `test:int` learned it in CI as
 * `DATABASE_URL: expected string, received undefined` (`TP-319`), and the lesson was written
 * down and not carried across: by 2026-12-25 the `dev` list was still the nine names `TP-85`
 * wrote while the schema below knew thirty, so a Docker stack had **no storage and no mail
 * transport** — the website served no photographs, the outbox filled up and the dispatcher
 * sent nothing.
 *
 * Neither failure is loud. An optional variable that never arrives is indistinguishable from
 * one nobody configured, which is exactly what `/health` reported: `skipped`.
 *
 * So the schema is the source and this test is the only thing joining the two files.
 *
 * `process.cwd()` is `backend/apps/api`, the way `released-version.spec.ts` finds the manifest.
 */
const API = process.cwd();
const BACKEND = join(API, '..', '..');

/** The task names that start the product, and so must be able to read all of its settings. */
const RUNTIME_TASKS = ['dev', 'dev:worker'] as const;

/**
 * `turbo.json` carries `//` comments, so it is JSONC rather than JSON. Only a line that
 * *begins* with `//` is a comment: `"$schema": "https://turborepo.com/schema.json"` holds a
 * `//` of its own, and stripping that would leave a file that does not parse.
 */
function readTurboTasks(): Record<string, { env?: string[] }> {
  const text = readFileSync(join(BACKEND, 'turbo.json'), 'utf8')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');
  return (JSON.parse(text) as { tasks: Record<string, { env?: string[] }> }).tasks;
}

/**
 * The names the schema declares, read as text.
 *
 * Importing the schema would work and is not better: a spec that reads the file sees what a
 * person reads, and cannot be satisfied by a key that exists only after some branch runs.
 * Each key sits at one indent inside the object and is followed by `z`, which the file's other
 * upper-case keys — the production URLs at the top — are not.
 */
function schemaVariables(): string[] {
  const text = readFileSync(join(API, 'src', 'platform', 'config', 'env.schema.ts'), 'utf8');
  const names = [...text.matchAll(/^ {4}([A-Z][A-Z0-9_]+):\s*z/gm)].map((m) => m[1]!);
  return [...new Set(names)].sort();
}

/** Turbo's own wildcard: `*` stands for any run of characters, and nothing else is special. */
function matches(pattern: string, name: string): boolean {
  const escaped = pattern.replaceAll(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*');
  return new RegExp(`^${escaped}$`).test(name);
}

describe('turbo passes the runtime tasks every variable the schema knows', () => {
  const tasks = readTurboTasks();
  const variables = schemaVariables();

  // If this is ever 0 the regex above has stopped matching the file and every other
  // assertion here passes vacuously, which is the one way this guard could lie.
  it('reads the schema at all', () => {
    expect(variables.length).toBeGreaterThan(25);
    expect(variables).toContain('DATABASE_URL');
    expect(variables).toContain('STORAGE_BUCKET');
  });

  it.each(RUNTIME_TASKS)('%s declares an env list', (task) => {
    expect(tasks[task]?.env, `turbo.json has no env list for ${task}`).toBeDefined();
  });

  it.each(RUNTIME_TASKS)('%s can receive all of them', (task) => {
    const patterns = tasks[task]?.env ?? [];
    const missing = variables.filter((name) => !patterns.some((p) => matches(p, name)));

    expect(
      missing,
      `turbo would strip these before \`${task}\` starts, so the application cannot read them: ` +
        `${missing.join(', ')}. Add the name, or the family's prefix, to tasks["${task}"].env.`,
    ).toEqual([]);
  });
});
