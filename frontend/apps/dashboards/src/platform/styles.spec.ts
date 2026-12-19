import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

import { describe, expect, it } from 'vitest';

/**
 * `TP-272`. Every `--tp-…` this app reads is one `@tourpass/ui` declares.
 *
 * **A custom property that does not exist fails silently.** The browser drops the declaration
 * and the element inherits whatever was above it, so the page looks *almost* right — which is
 * how `--tp-text-2xl` got written into the sign-in card's title while the token scale stops at
 * `--tp-text-xl`. Nothing reports it: not `tsc`, not ESLint, not `vite build`.
 *
 * `tokens.spec.ts` in `@tourpass/ui` asks the same question of the package's own TypeScript. This
 * asks it of the consumer, which is where the names are actually typed out.
 */

const require_ = createRequire(import.meta.url);
const tokensCss = readFileSync(require_.resolve('@tourpass/ui/tokens.css'), 'utf8');

const declared = new Set([...tokensCss.matchAll(/^\s*(--tp-[a-z0-9-]+)\s*:/gm)].map((match) => match[1]!));

/** Every `*.module.css` under `src/`, with its path, newest folder first. */
function stylesheets(folder: string): { path: string; css: string }[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);

    if (entry.isDirectory()) return stylesheets(path);
    if (!entry.name.endsWith('.module.css')) return [];

    return [{ path, css: readFileSync(path, 'utf8') }];
  });
}

const sheets = stylesheets(join(__dirname, '..'));

describe('TP-272: the design tokens this app uses', () => {
  it('finds the stylesheets and the tokens', () => {
    expect(declared.size).toBeGreaterThan(30);
    expect(sheets.length).toBeGreaterThan(0);
  });

  it.each(sheets.map((sheet) => [sheet.path.split('src')[1] ?? sheet.path, sheet.css]))(
    '%s names only tokens that exist',
    (_path, css) => {
      const used = [...css.matchAll(/var\((--tp-[a-z0-9-]+)/g)].map((match) => match[1]!);

      expect(used.length).toBeGreaterThan(0);
      expect([...new Set(used)].filter((name) => !declared.has(name))).toEqual([]);
    },
  );
});
