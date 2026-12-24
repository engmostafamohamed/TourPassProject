import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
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
 *
 * **`TP-425` added the other half**, which this app had been missing while `@tourpass/ui` and the
 * website both had it: a `*.module.css` import that points at nothing, and a `styles.x` that the
 * stylesheet never declares. Vite generates `declare module '*.module.css'`, so *any* path
 * type-checks — including one that is not there — and `styles.anything` is a string, including a
 * class nobody wrote. `TP-440` lost five stylesheets to exactly this on the website with `next
 * build` as the only thing that found them, and this app has no build that would.
 *
 * The walking below is a third copy of the website's, deliberately: a test helper in a shipped
 * package is machinery in the wrong place, and the helper is shorter than the import would be.
 * `messages.spec.ts` says the same of its own.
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

const src = join(__dirname, '..');
const sheets = stylesheets(src);

/** Every component under `src/`, specs left out. */
function components(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);

    if (entry.isDirectory()) return components(path);
    return entry.name.endsWith('.tsx') && !entry.name.endsWith('.spec.tsx') ? [path] : [];
  });
}

/** How a path reads in a test name: `portals/client/features/auth/components/auth-card.tsx`. */
function shortly(path: string): string {
  return relative(src, path).replaceAll('\\', '/');
}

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

describe('TP-425: the stylesheet a component imports', () => {
  const files = components(src);

  it('finds the components', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((path) => [shortly(path), path]))('%s', (_name, path) => {
    const source = readFileSync(path, 'utf8');
    const imported = /import\s+styles\s+from\s+'(\.\/[a-z0-9.-]+\.module\.css)'/.exec(source)?.[1];

    if (imported === undefined) {
      // A component with no stylesheet of its own is allowed — most of this app's are. One that
      // names a file it does not import under the name `styles` is this regular expression going
      // stale, which is worth failing over.
      expect(source).not.toContain('.module.css');
      return;
    }

    const stylesheet = join(dirname(path), imported);
    expect(existsSync(stylesheet), `${imported} is imported and does not exist`).toBe(true);

    const declared = new Set(
      [...readFileSync(stylesheet, 'utf8').matchAll(/\.([A-Za-z][A-Za-z0-9_-]*)/g)].map((match) => match[1]!),
    );
    const used = [...new Set([...source.matchAll(/\bstyles\.([A-Za-z][A-Za-z0-9_]*)/g)].map((m) => m[1]!))];

    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !declared.has(name))).toEqual([]);
  });
});
