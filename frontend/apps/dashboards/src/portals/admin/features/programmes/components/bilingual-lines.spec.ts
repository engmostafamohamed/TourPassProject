import { describe, expect, it } from 'vitest';

import { linesToText, textToLines } from './bilingual-lines';

/**
 * A list in a text box, and back (`TP-56`).
 *
 * Small, and worth its own spec because three forms depend on it agreeing with the server about
 * what a blank line means: the API drops them (`tidyPolicy`), so the form has to as well or what
 * somebody sees after a save is not what they typed.
 */
describe('TP-56: a list of lines in one box', () => {
  it('TP-56 drops blank lines and trims the rest, which is what the server does too', () => {
    expect(textToLines('A sunhat\n\n  Comfortable shoes  \n\n')).toEqual(['A sunhat', 'Comfortable shoes']);
  });

  it('TP-56 answers an empty list for an empty box, and for anything that is not text', () => {
    expect(textToLines('')).toEqual([]);
    expect(textToLines('   \n  ')).toEqual([]);
    expect(textToLines(undefined)).toEqual([]);
  });

  it('TP-56 round-trips a list that holds no blanks', () => {
    const lines = ['قبعة للشمس', 'حذاء مريح'];

    expect(textToLines(linesToText(lines))).toEqual(lines);
  });
});
