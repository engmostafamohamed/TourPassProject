import { describe, expect, it } from 'vitest';

import { pickText, pickTextOrNull } from './text';

const cairo = { en: 'Cairo', ar: 'القاهرة' };

describe('pickText', () => {
  it('gives the language asked for', () => {
    expect(pickText(cairo, 'en')).toBe('Cairo');
    expect(pickText(cairo, 'ar')).toBe('القاهرة');
  });

  /**
   * The rule the prototype states in `tour-i18n.js`: anything missing stays English, so a half
   * translated language still reads. A heading with nothing in it is worse than one in the
   * wrong language.
   */
  it('falls back to English when the translation is empty', () => {
    expect(pickText({ en: 'Cairo', ar: '' }, 'ar')).toBe('Cairo');
    expect(pickText({ en: 'Cairo', ar: '   ' }, 'ar')).toBe('Cairo');
  });

  it('does not fall back the other way, because there is nowhere to fall back to', () => {
    expect(pickText({ en: '', ar: 'القاهرة' }, 'en')).toBe('');
  });
});

describe('pickTextOrNull', () => {
  it('gives null for a column that is not there', () => {
    expect(pickTextOrNull(null, 'en')).toBeNull();
    expect(pickTextOrNull(undefined, 'ar')).toBeNull();
  });

  it('gives null rather than an empty string, so a caller can test it once', () => {
    expect(pickTextOrNull({ en: '', ar: '' }, 'ar')).toBeNull();
  });

  it('still falls back to English', () => {
    expect(pickTextOrNull({ en: 'A blurb', ar: '' }, 'ar')).toBe('A blurb');
  });
});
