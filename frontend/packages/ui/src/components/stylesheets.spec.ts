import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The guard that `css-modules.d.ts` needs beside it.
 *
 * `declare module '*.module.css'` makes **any** path type-check, including one that does not
 * exist, and makes `styles.anything` a string, including a class nobody wrote. `CLAUDE.md`
 * records what that costs: in `TP-440` five stylesheets were renamed, their imports were not,
 * and `typecheck`, `lint` and all 18 website tests passed — `next build` found it in a second.
 * This package has no build of its own, so nothing would have found it here at all.
 *
 * So these read the files as text, the way `tokens.spec.ts` reads the tokens. Two questions:
 * does the stylesheet a component imports exist, and does every class it reaches for exist
 * inside it. Both are silent failures otherwise — a missing stylesheet renders an unstyled
 * component, and a missing class renders `className="undefined"`, which looks like a styling
 * mistake rather than a typo.
 */

const components = join(__dirname);
const files = readdirSync(components).filter((name) => name.endsWith('.tsx'));

/** The `*.module.css` a component imports, if it imports one. */
function stylesheetOf(source: string): string | undefined {
  return /import\s+styles\s+from\s+'(\.\/[a-z0-9.-]+\.module\.css)'/.exec(source)?.[1];
}

/** Every `styles.someClass` the component reads. */
function classesUsedIn(source: string): string[] {
  return [...source.matchAll(/\bstyles\.([A-Za-z][A-Za-z0-9_]*)/g)].map((match) => match[1]!);
}

/** Every `.someClass` the stylesheet declares. */
function classesDeclaredIn(css: string): Set<string> {
  return new Set([...css.matchAll(/\.([A-Za-z][A-Za-z0-9_-]*)/g)].map((match) => match[1]!));
}

describe('the components’ stylesheets', () => {
  it('finds the components', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  describe.each(files)('%s', (file) => {
    const source = readFileSync(join(components, file), 'utf8');
    const stylesheet = stylesheetOf(source);

    it('imports a stylesheet that exists', () => {
      // A component with no stylesheet is allowed; one that names a file that is not there is
      // the fault this whole spec exists for.
      if (stylesheet === undefined) {
        expect(source).not.toContain('.module.css');
        return;
      }

      expect(existsSync(join(components, stylesheet))).toBe(true);
    });

    it('uses only classes the stylesheet declares', () => {
      if (stylesheet === undefined) return;

      const declared = classesDeclaredIn(readFileSync(join(components, stylesheet), 'utf8'));
      const used = classesUsedIn(source);

      expect(used.length).toBeGreaterThan(0);
      expect(used.filter((name) => !declared.has(name))).toEqual([]);
    });
  });
});
