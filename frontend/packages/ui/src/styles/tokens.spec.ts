import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { TOKENS } from '../index.js';

const read = (file: string): string => readFileSync(join(__dirname, file), 'utf8');
const tokensCss = read('tokens.css');
const baseCss = read('base.css');

/** Every `--tp-…` the stylesheet declares. */
function declaredIn(css: string): Set<string> {
  return new Set([...css.matchAll(/^\s*(--tp-[a-z0-9-]+)\s*:/gm)].map((match) => match[1]!));
}

/** Every `--tp-…` a stylesheet reads back out with `var()`. */
function usedIn(css: string): Set<string> {
  return new Set([...css.matchAll(/var\((--tp-[a-z0-9-]+)/g)].map((match) => match[1]!));
}

const declared = declaredIn(tokensCss);

describe('the design tokens', () => {
  it('declares something, and declares each name once', () => {
    const names = [...tokensCss.matchAll(/^\s*(--tp-[a-z0-9-]+)\s*:/gm)].map((m) => m[1]!);

    expect(names.length).toBeGreaterThan(30);
    expect(new Set(names).size).toBe(names.length);
  });

  /**
   * The one that matters. `TOKENS` in TypeScript and the custom properties in CSS are two
   * lists of the same names, and a rename in one produces `var(--tp-gone)` in the other —
   * which is not an error anywhere: the browser drops the declaration and the element
   * inherits a colour that looks almost right.
   */
  it.each(Object.entries(TOKENS))('TOKENS.%s points at a property that exists', (_name, value) => {
    const property = /^var\((--tp-[a-z0-9-]+)\)$/.exec(value)?.[1];

    expect(property, `${value} is not a plain var(--tp-…) reference`).toBeDefined();
    expect(declared).toContain(property!);
  });

  it('reads back only tokens it declared', () => {
    const missing = [...usedIn(tokensCss)].filter((token) => !declared.has(token));

    expect(missing).toEqual([]);
  });
});

describe('the base stylesheet', () => {
  it('uses only tokens that exist', () => {
    const missing = [...usedIn(baseCss)].filter((token) => !declared.has(token));

    expect(missing).toEqual([]);
  });

  it('imports the tokens, so one import is enough for an app', () => {
    expect(baseCss).toContain("@import './tokens.css'");
  });

  /**
   * CLAUDE.md: no horizontal scroll at 390px, and visible focus. Both are one line that is
   * easy to lose in a later edit and hard to notice is gone.
   */
  it('keeps the page from scrolling sideways', () => {
    expect(baseCss).toMatch(/overflow-x:\s*hidden/);
  });

  it('shows focus to a keyboard, and does not remove the outline', () => {
    expect(baseCss).toMatch(/:focus-visible/);
    expect(baseCss).toMatch(/outline:\s*2px solid/);
    expect(baseCss).not.toMatch(/outline:\s*(none|0)\b/);
  });

  it('puts Cairo in the stack, so Arabic is not rendered in a fallback', () => {
    expect(tokensCss).toMatch(/--tp-font-sans:[^;]*'Cairo'/);
  });

  /**
   * Right-to-left comes from logical properties. A `margin-left` or a `left:` in shared CSS is
   * a rule that does not flip, and the Arabic page is where it shows.
   */
  it('positions with logical properties, so Arabic flips on its own', () => {
    const physical = [...baseCss.matchAll(/^\s*(margin|padding|border)-(left|right)\s*:/gm)];

    expect(physical.map((m) => m[0]!.trim())).toEqual([]);
  });
});
