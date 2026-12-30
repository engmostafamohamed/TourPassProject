import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The website's corners and shadows still measure what the prototype's do.
 *
 * **They did not.** `--tp-radius-lg: 20px` appears nought times in design/tourpass.html and
 * nought in tourpass-booking.html, while it is 51 times in tourpass-app.html and 383 in
 * tourpass-admin.html — so nine of the website's cards wore the back office's corner. And
 * `--tp-shadow-sm` and `--tp-shadow-md` were `rgb(67 89 113 / 0.1)` and `rgb(67 89 113 / 0.18)`,
 * which are character for character tourpass-app.html's own `--shadow` and `--shadow-lg`: the
 * client app's two shadows, copied into a scale nothing but the website reads (TP-465, D69).
 *
 * So this reads design/ as text and compares, rather than asserting our own numbers back at
 * ourselves — a test that checks the token says `0 10px 30px` proves only that somebody typed it
 * twice. It is the device auth-card.spec.ts, photos.spec.mts and schedule-defaults.spec.ts
 * already use, and it is the only thing that notices when the prototype moves.
 */

const repo = join(import.meta.dirname, '..', '..', '..', '..', '..');

const read = (file: string): string => readFileSync(join(repo, file), 'utf8');
const design = (file: string): string => read(join('design', file));
const tokens = (): string => read(join('frontend', 'packages', 'ui', 'src', 'styles', 'tokens.css'));

/** Every stylesheet of this app, as [path, contents]. */
function stylesheets(): [string, string][] {
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : [],
    );

  return walk(join(import.meta.dirname, '..')).map((p) => [p, readFileSync(p, 'utf8')]);
}

/** Every `box-shadow:` in a style attribute or the style block, with its radius if it has one. */
function shadowedSurfaces(markup: string): { shadow: string; radius: string | undefined }[] {
  return [...markup.matchAll(/style="([^"]*box-shadow[^"]*)"/gu)].flatMap((m) => {
    const attribute = m[1];
    if (attribute === undefined) return [];

    const shadow = /box-shadow: *([^;"]+)/u.exec(attribute)?.[1]?.trim();
    if (shadow === undefined) return [];

    return [{ shadow, radius: /border-radius: *([^;"]+)/u.exec(attribute)?.[1]?.trim() }];
  });
}

describe('the website is square, as the prototype is', () => {
  it('finds no 20px corner anywhere a visitor can see', () => {
    for (const file of ['tourpass.html', 'tourpass-booking.html']) {
      expect(design(file), file).not.toMatch(/border-radius: *20px/u);
    }
  });

  it('finds the 20px corner in both dashboards, which is whose it is', () => {
    for (const file of ['tourpass-app.html', 'tourpass-admin.html']) {
      expect(design(file).match(/border-radius: *20px/gu)?.length ?? 0, file).toBeGreaterThan(20);
    }
  });

  it('elevates a card rather than rounding it, in 60 of the 63 the prototype draws', () => {
    const rounded = shadowedSurfaces(design('tourpass.html')).filter(
      (s) => s.radius !== undefined && !s.radius.includes('%'),
    );

    // Two circles carry both, and nothing else does: an elevated surface here is a square one.
    expect(rounded).toEqual([]);
  });

  it('leaves --tp-radius-lg to the dashboards, and reads it in no stylesheet of its own', () => {
    // Asserted on the token's own comment, because a reader who reaches for it lands there.
    expect(tokens()).toMatch(/--tp-radius-lg[\s\S]{0,80}20px/u);

    const reading = stylesheets().filter(([, css]) => css.includes('--tp-radius-lg'));

    expect(reading.map(([file]) => file)).toEqual([]);
  });
});

describe('the website shadows with the brand ink', () => {
  /** The three levels, measured by counting design/tourpass.html. */
  const levels = [
    ['--tp-shadow-sm', '0 10px 30px', 0.09, 17],
    ['--tp-shadow-md', '0 14px 38px', 0.12, 15],
    ['--tp-shadow-lg', '0 18px 44px', 0.13, 5],
  ] as const;

  it.each(levels)("%s is the prototype's own, used %s at .%s there", (token, geometry, alpha) => {
    const wanted = `${geometry} rgba(28,36,54,${String(alpha).replace(/^0/u, '')})`;

    expect(design('tourpass.html')).toContain(wanted);
    expect(tokens()).toContain(`${token}: ${geometry} rgb(28 36 54 / ${alpha});`);
  });

  it.each(levels)('%s is drawn at least as often as this file claims', (_token, geometry, _a, count) => {
    const seen = design('tourpass.html').split(geometry).length - 1;

    expect(seen).toBeGreaterThanOrEqual(count);
  });

  it("never reaches for the one colour that is not the brand's", () => {
    // rgb(67 89 113) is #435971 and appears nowhere in the website prototype at all.
    expect(design('tourpass.html')).not.toMatch(/67, ?89, ?113/u);

    // Declarations only. The comment above them quotes the two old values on purpose, and the
    // first version of this test failed on that comment — which is the guard reading the record
    // of the defect as the defect.
    const declared = tokens()
      .split('\n')
      .filter((line) => /^\s*--tp-/u.test(line));

    expect(declared.join('\n')).not.toMatch(/67 89 113/u);
  });

  it('keeps a separate shadow for the one card that sits on the dark band', () => {
    expect(design('tourpass.html')).toContain('box-shadow:0 14px 36px rgba(11,26,22,.28)');
    expect(tokens()).toContain('--tp-shadow-on-dark: 0 14px 36px rgb(11 26 22 / 0.28);');
  });
});
