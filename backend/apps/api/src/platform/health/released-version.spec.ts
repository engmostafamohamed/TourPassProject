import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * `BACKEND_VERSION` is the number `/health` reports, and release-please writes it from
 * `.release-please-manifest.json` whenever it cuts a release. Nothing had ever checked that the
 * two agree, although the constant's own comment warns that editing it by hand puts the version
 * the API reports out of step with the tag it was built from (TP-456).
 *
 * Both files are read as text, the way `schedule-defaults.spec.ts` reads `design/tp-store.js`:
 * importing the constant would read `@tourpass/shared`'s `dist`, so a build nobody had rerun
 * would fail this for a reason that has nothing to do with the release.
 *
 * `process.cwd()` is `backend/apps/api`, the way `openapi.contract.spec.ts` finds the contracts.
 */
const API = process.cwd();
const REPO_ROOT = join(API, '..', '..', '..');

const manifest = JSON.parse(readFileSync(join(REPO_ROOT, '.release-please-manifest.json'), 'utf8')) as Record<
  string,
  string
>;

const sharedIndex = readFileSync(join(REPO_ROOT, 'backend', 'packages', 'shared', 'src', 'index.ts'), 'utf8');

describe('TP-456 the version the API reports', () => {
  it('is the version release-please last released', () => {
    // Both are written by the same release commit, so they can only disagree if somebody edited
    // one of them -- which is the thing the constant's own comment asks nobody to do.
    expect(sharedIndex).toContain(`export const BACKEND_VERSION = '${manifest['.']}';`);
  });

  it('keeps the annotation release-please finds the line by', () => {
    // `release-please-config.json` lists that file under `extra-files`, and the updater finds the
    // line by this trailing comment and nothing else. Take the comment away and release-please
    // stops writing the version -- with no error, on a release that still succeeds, so the API
    // would go on reporting whatever number was last written there for ever.
    expect(sharedIndex).toContain(
      `export const BACKEND_VERSION = '${manifest['.']}'; // x-release-please-version`,
    );
  });
});
