import { LANGUAGES, type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { MESSAGES } from '../../test/intl';
import { enquiryMessageKey, fieldMessageKey } from './api';

/**
 * Turning a refusal into a sentence (`UC-W08`).
 *
 * These are the two functions the form reads a refused submit through, and the catalogue guard
 * cannot see either of them: the component writes `t(fieldMessageKey(path))`, which is neither a
 * literal nor a template, so a key nobody wrote would print `contact.errTooMany` on a live page in
 * whichever language nobody looked at. The maps are data, so they are read against the real
 * catalogues here instead — a better check than any text scan (`TP-46`).
 */

const EVERY_KEY = [
  fieldMessageKey('name'),
  fieldMessageKey('email'),
  fieldMessageKey('message'),
  fieldMessageKey('programme'),
  enquiryMessageKey('RATE_LIMITED'),
  enquiryMessageKey('UPSTREAM_FAILED'),
  // The two the browser decides for itself, which no refusal can name (see `api.ts`).
  'errEmailRequired',
  'sending',
];

describe('fieldMessageKey', () => {
  it('names the sentence for each field a refusal can name', () => {
    expect(fieldMessageKey('name')).toBe('errName');
    expect(fieldMessageKey('email')).toBe('errEmailInvalid');
    expect(fieldMessageKey('message')).toBe('errMessage');
    expect(fieldMessageKey('programme')).toBe('errProgramme');
  });

  it('answers nothing for a field this form has not got', () => {
    // A newer API could refuse something the form does not show. Putting that message beside no
    // control at all would be silence; the form falls back to the one sentence instead.
    expect(fieldMessageKey('locale')).toBeNull();
    expect(fieldMessageKey('')).toBeNull();
  });
});

describe('enquiryMessageKey', () => {
  it('tells "you have sent a few already" apart from "that did not go"', () => {
    expect(enquiryMessageKey('RATE_LIMITED')).toBe('errTooMany');
  });

  it('falls back for everything else, including a code nobody has seen', () => {
    // A 500, a 502 and a dropped connection are all "it did not go" to a visitor, and printing a
    // raw code at them is worse than saying so.
    expect(enquiryMessageKey('UPSTREAM_FAILED')).toBe('errFailed');
    expect(enquiryMessageKey('INTERNAL')).toBe('errFailed');
    expect(enquiryMessageKey('SOMETHING_NEWER')).toBe('errFailed');
  });
});

describe('the catalogue', () => {
  it.each(LANGUAGES)('answers every key these maps can produce (%s)', (language: Language) => {
    const contact = MESSAGES[language]['contact'] as Record<string, string>;

    for (const key of EVERY_KEY) {
      expect(contact[key as string], `${language}.contact.${String(key)}`).toBeTruthy();
    }
  });
});
