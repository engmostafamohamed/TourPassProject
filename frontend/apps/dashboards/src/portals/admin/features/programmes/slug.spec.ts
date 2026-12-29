import { describe, expect, it } from 'vitest';

import { SLUG_MAX, slugify } from './slug';

/**
 * `TP-55`. The proposal the wizard makes, pinned exactly.
 *
 * **It is the backend's `slugify` written again**, because the two workspaces share no code by
 * design. What keeps the two honest is this file and `slug.spec.ts` on the backend asserting the
 * same answers — a drift is a red test rather than a web address the server then refuses.
 */

describe('slugify', () => {
  it.each([
    ['Cairo in four days', 'cairo-in-four-days'],
    ['Luxor & Aswan', 'luxor-aswan'],
    ['  Abu Simbel  ', 'abu-simbel'],
    ['Nile Cruise 2027', 'nile-cruise-2027'],
    ['Café du Nil', 'cafe-du-nil'],
    ['Red---Sea', 'red-sea'],
  ])('proposes %s as %s', (title, slug) => {
    expect(slugify(title)).toBe(slug);
  });

  /**
   * An Arabic title proposes nothing, and that is the honest answer. A slug is Latin by the
   * contract's own pattern, so the alternative is a transliteration nobody asked for — the
   * wizard asks for the English title first for exactly this reason.
   */
  it.each([['رحلة إلى الأقصر'], ['···'], ['']])('proposes nothing for %s', (title) => {
    expect(slugify(title)).toBe('');
  });

  it('never proposes one longer than the server accepts', () => {
    const proposed = slugify('a'.repeat(200));

    expect(proposed.length).toBeLessThanOrEqual(SLUG_MAX);
  });

  /** The slice can land on a hyphen, and a trailing hyphen is refused by the pattern. */
  it('never proposes one that ends in a hyphen', () => {
    const title = `${'word '.repeat(11)}tail`;

    expect(slugify(title).endsWith('-')).toBe(false);
    expect(slugify(title)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
  });
});
