import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { ConflictNotice } from './conflict-notice';

/**
 * `UC-S02` criterion 2, as the person sees it.
 *
 * The refusal itself is asserted against the running API in
 * `create-or-edit-a-programme.int-spec.ts` — *nothing is written*. This is the other half: what
 * somebody holding an afternoon's work is actually told.
 */

function render(language: Language): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <ConflictNotice conflict={{ sentVersion: 3, currentVersion: 5 }} onReload={() => undefined} />,
  );
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-55: the version conflict notice', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('says what happened and that nothing was written', () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.conflict.title);
      expect(html).toContain(copy.programmes.conflict.keep);
    });

    /** It is announced, because somebody has just pressed Save and is looking at the button. */
    it('is announced rather than only shown', () => {
      expect(render(language)).toContain('role="alert"');
    });

    it('offers a reload and nothing that throws the work away', () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.conflict.reload);
      expect(html).not.toContain('type="submit"');
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/\bprogrammes\.[a-zA-Z]/u);
    });
  });

  it('names both versions, in English digits', () => {
    const html = render('en');

    expect(html).toContain('version 3');
    expect(html).toContain('version 5');
  });

  /** `TP-52`'s lesson: a number interpolated into Arabic prose arrives through `formatNumber`. */
  it('names both versions in Arabic digits on an Arabic page', () => {
    const text = render('ar').replace(/<[^>]*>/gu, ' ');

    expect(text).toContain('٣');
    expect(text).toContain('٥');
    expect(text).not.toMatch(/\d/u);
  });
});
