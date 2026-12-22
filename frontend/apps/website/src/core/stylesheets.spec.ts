import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The two ways a style can go missing on this site without anything saying so.
 *
 * **A renamed stylesheet.** Next generates `declare module '*.module.css'`, so *any* path
 * type-checks — including one that is not there — and `styles.anything` is a string, including a
 * class nobody wrote. In `TP-440` five sections were renamed, their imports were not, and
 * `typecheck`, `lint` and all 18 tests passed; `next build` found it in a second. A build is a
 * minute and this is a second, and `@tourpass/ui` has had the same guard since `TP-272`.
 *
 * **A token that does not exist.** The browser drops `var(--tp-nothing)` and the element
 * inherits whatever was above it, so the page looks *almost* right — which is how
 * `--tp-text-2xl` was written into the dashboards' sign-in card while the scale stops at
 * `--tp-text-xl`. Nothing reports that at all, not even a build. This app reads more than fifty
 * tokens and nothing had ever checked one.
 *
 * Both questions are asked of the files as text, which is why this is the one spec in the
 * rendering pass that renders nothing.
 */

const src = join(__dirname, '..');
const require_ = createRequire(import.meta.url);
const tokens = new Set(
  [
    ...readFileSync(require_.resolve('@tourpass/ui/tokens.css'), 'utf8').matchAll(
      /^\s*(--tp-[a-z0-9-]+)\s*:/gm,
    ),
  ].map((match) => match[1]!),
);

/** Every file under `src/` whose name ends one of these ways. */
function filesEnding(suffix: string, folder = src): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);

    if (entry.isDirectory()) return filesEnding(suffix, path);
    return entry.name.endsWith(suffix) ? [path] : [];
  });
}

/** How a path reads in a test name: `features/home/sections/hero.tsx`. */
function shortly(path: string): string {
  return relative(src, path).replaceAll('\\', '/');
}

const components = filesEnding('.tsx').filter((path) => !path.endsWith('.spec.tsx'));
const stylesheets = filesEnding('.module.css');

describe('the stylesheet a component imports', () => {
  it('finds the components and the stylesheets', () => {
    expect(components.length).toBeGreaterThan(20);
    expect(stylesheets.length).toBeGreaterThan(20);
  });

  it.each(components.map((path) => [shortly(path), path]))('%s', (_name, path) => {
    const source = readFileSync(path, 'utf8');
    const imported = /import\s+styles\s+from\s+'(\.\/[a-z0-9.-]+\.module\.css)'/.exec(source)?.[1];

    if (imported === undefined) {
      // A component with no stylesheet is allowed. One that names a file it does not import
      // under the name `styles` is this regex going stale, which is worth failing over.
      expect(source).not.toContain('.module.css');
      return;
    }

    const stylesheet = join(dirname(path), imported);
    expect(existsSync(stylesheet), `${imported} is imported and does not exist`).toBe(true);

    const declared = new Set(
      [...readFileSync(stylesheet, 'utf8').matchAll(/\.([A-Za-z][A-Za-z0-9_-]*)/g)].map((match) => match[1]!),
    );
    const used = [
      ...new Set([...source.matchAll(/\bstyles\.([A-Za-z][A-Za-z0-9_]*)/g)].map((match) => match[1]!)),
    ];

    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !declared.has(name))).toEqual([]);
  });
});

describe('the design tokens a stylesheet reads', () => {
  it('finds the tokens', () => {
    expect(tokens.size).toBeGreaterThan(30);
  });

  it.each(stylesheets.map((path) => [shortly(path), path]))('%s', (_name, path) => {
    const used = [...readFileSync(path, 'utf8').matchAll(/var\((--tp-[a-z0-9-]+)/g)].map(
      (match) => match[1]!,
    );

    expect([...new Set(used)].filter((name) => !tokens.has(name))).toEqual([]);
  });
});
