import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { TYPES } from '../fixtures';
import { NewProgrammeForm } from './new-programme-form';

/**
 * `UC-S02` criterion 1: starting one.
 *
 * **It asks for almost nothing**, which is the prototype's own rule — `peErrors(f, full)` says a
 * draft needs only its English title — and that is what the first test holds it to. A wizard that
 * grew a price field, a cities field and an itinerary would be a wizard nobody finishes.
 */

function render(language: Language): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(<NewProgrammeForm types={TYPES} onCreated={() => undefined} />);
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-55: the new-programme form', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for the title, the address and the kind, and nothing else', () => {
      const html = render(language);
      const controls = [...html.matchAll(/<(?:input|select|textarea)[^>]*id="([^"]+)"/gu)].map(
        (match) => match[1],
      );

      expect(controls).toEqual(['new-programme-title-en', 'new-programme-slug', 'new-programme-type']);
    });

    it('puts a label on every control', () => {
      const html = render(language);
      const labels = [...html.matchAll(/<label[^>]*for="([^"]+)"/gu)].map((match) => match[1]);
      const controls = [...html.matchAll(/<(?:input|select)[^>]*id="([^"]+)"/gu)].map((m) => m[1]);

      for (const control of controls) expect(labels).toContain(control);
    });

    /** It says so, because a draft nobody can see is the thing somebody will otherwise ask about. */
    it('says the programme will be a draft', () => {
      expect(render(language)).toContain(copy.programmes.new.note);
    });

    it('offers the kinds the server answered with', () => {
      const html = render(language);

      expect(html).toContain(language === 'en' ? 'Day trip' : 'رحلة يوم');
      expect(html).toContain('value="day"');
      expect(html).toContain('value="package"');
    });

    /** A slug and an English title are Latin whichever language the back office is read in. */
    it('writes the address and the English title the right way round', () => {
      const html = render(language);
      const ltr = [...html.matchAll(/<input dir="ltr"[^>]*id="([^"]+)"/gu)].map((match) => match[1]);

      expect(ltr).toEqual(['new-programme-title-en', 'new-programme-slug']);
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/\b(programmes|errors)\.[a-zA-Z]/u);
    });
  });
});
