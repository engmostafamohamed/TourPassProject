import { describe, expect, it } from 'vitest';

import { oneLine } from './contact.js';

describe('reading a contact detail out of a settings row', () => {
  it('keeps the spacing the business wrote', () => {
    // `+20 2 2735 0100`, not `+20227350100`. A telephone number on a page is read by a person,
    // and normalising it to E.164 would publish a number nobody wrote.
    expect(oneLine('+20 2 2735 0100')).toBe('+20 2 2735 0100');
  });

  it('answers an empty string for anything that is not text', () => {
    // A `Json` column takes whatever was written to it, and `settings` is edited by hand. An
    // object here would reach a page as `[object Object]`.
    for (const value of [null, undefined, 42, true, { email: 'x' }, ['a']]) {
      expect(oneLine(value)).toBe('');
    }
  });

  it('collapses a newline rather than refusing the row', () => {
    // This value reaches an email header and a page's markup. A trailing newline in a settings
    // row is a slip, not an instruction — and refusing it would blank the contact page over a
    // stray keystroke.
    expect(oneLine('12 Abu El Feda St,\nZamalek,\r\n Cairo  ')).toBe('12 Abu El Feda St, Zamalek, Cairo');
  });

  it('bounds the length, because every one of these is printed', () => {
    expect(oneLine('x'.repeat(500)).length).toBe(200);
    expect(oneLine('x'.repeat(500), 20).length).toBe(20);
  });
});
