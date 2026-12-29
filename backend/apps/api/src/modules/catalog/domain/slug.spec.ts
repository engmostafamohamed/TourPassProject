import { describe, expect, it } from 'vitest';

import { SLUG_MAX, SLUG_MIN, slugFieldProblem, slugProblem, slugify } from './slug.js';

describe('TP-55 what a slug may be', () => {
  it('TP-55 accepts the slugs the catalogue already uses', () => {
    // The seed's own, which are the shape this rule has to keep working.
    for (const slug of ['cairo4', 'luxaswan5', 'abusimbel', 'giftun', 'eg11']) {
      expect(slugProblem(slug), slug).toBeNull();
    }
  });

  it('TP-55 accepts hyphens between words and refuses them at either end', () => {
    expect(slugProblem('nile-cruise-5-nights')).toBeNull();
    expect(slugProblem('-nile')).toBe('malformed');
    expect(slugProblem('nile-')).toBe('malformed');
    expect(slugProblem('nile--cruise')).toBe('malformed');
  });

  it('TP-55 refuses anything that is not a lower-case letter, a number or a hyphen', () => {
    // Each of these is legal in a URL path and each reads as something other than a page.
    for (const slug of ['Nile', 'nile_cruise', 'nile.cruise', 'nile cruise', 'نيل', 'nile/cruise']) {
      expect(slugProblem(slug), slug).toBe('malformed');
    }
  });

  it('TP-55 refuses a slug that is empty, too short or too long, in that order', () => {
    expect(slugProblem('')).toBe('empty');
    expect(slugProblem('a'.repeat(SLUG_MIN - 1))).toBe('too_short');
    expect(slugProblem('a'.repeat(SLUG_MAX))).toBeNull();
    expect(slugProblem('a'.repeat(SLUG_MAX + 1))).toBe('too_long');
    // Length is read before the shape: "AB" is both too short and malformed, and being told it
    // is too short is the answer somebody can act on.
    expect(slugProblem('AB')).toBe('too_short');
  });

  it('TP-55 names the slug field in every refusal, in one shape', () => {
    for (const problem of ['empty', 'too_short', 'too_long', 'malformed'] as const) {
      const [field] = slugFieldProblem(problem).fields;

      expect(field?.path, problem).toBe('slug');
      expect(field?.reason, problem).toBe(problem);
      expect(field?.message.length, problem).toBeGreaterThan(0);
    }
  });
});

describe('TP-55 proposing a slug from a title', () => {
  it('TP-55 proposes something the rule then accepts', () => {
    const cases = [
      ['Luxor and Aswan, airport to airport', 'luxor-and-aswan-airport-to-airport'],
      ['Cairo in 4 days', 'cairo-in-4-days'],
      ['Abu Simbel', 'abu-simbel'],
      ['  Giftun   Island  ', 'giftun-island'],
      ['Luxor & Aswan!!', 'luxor-aswan'],
    ] as const;

    for (const [title, expected] of cases) {
      expect(slugify(title), title).toBe(expected);
      expect(slugProblem(slugify(title)), title).toBeNull();
    }
  });

  it('TP-55 strips the accents rather than turning them into hyphens', () => {
    expect(slugify('Café du Nil')).toBe('cafe-du-nil');
  });

  it('TP-55 answers nothing for a title with nothing usable in it', () => {
    // Arabic alone and punctuation alone. Inventing a slug here would hand the editor an address
    // they did not choose; the empty string sends them to type one, and `slugProblem` refuses it.
    expect(slugify('الأقصر وأسوان')).toBe('');
    expect(slugify('!!!')).toBe('');
    expect(slugProblem(slugify('!!!'))).toBe('empty');
  });

  it('TP-55 keeps a long title inside the limit and does not end it on a hyphen', () => {
    const proposed = slugify(`${'word '.repeat(40)}end`);

    expect(proposed.length).toBeLessThanOrEqual(SLUG_MAX);
    expect(proposed.endsWith('-')).toBe(false);
    expect(slugProblem(proposed)).toBeNull();
  });
});
