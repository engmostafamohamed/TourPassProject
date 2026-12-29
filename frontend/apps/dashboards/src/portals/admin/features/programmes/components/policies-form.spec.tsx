import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { PROGRAMME } from '../fixtures';
import { PoliciesForm } from './policies-form';

/**
 * What a programme promises (`UC-S03` criterion 3, `TP-56`).
 *
 * The one thing here that is a business rule rather than a layout: the form **says** that a free
 * window and refund steps are alternatives (`D59`). It does not enforce it — the server does, and a
 * form that greyed the steps out would be a second opinion about a rule it does not own — so what
 * is asserted is that the sentence is on the screen in both languages, since it is the only place
 * anybody is told.
 */

function render(language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <PoliciesForm programme={PROGRAMME} onSaved={() => undefined} onConflict={() => undefined} />,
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

describe('TP-56: the policies form', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it(`TP-56 says the window and the steps are alternatives, in ${language}`, () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.policies.cancellationNote);
      expect(html).toContain(copy.programmes.policies.freeHoursHint);
    });

    it(`TP-56 leaks no translation key in ${language}`, () => {
      const html = render(language);

      expect(html).not.toContain('programmes.policies');
      expect(html).not.toContain('programmes.form');
    });
  });

  it('TP-56 shows every refund step the programme has', () => {
    const html = render();

    expect(html).toContain('id="policy-tier-0-days"');
    expect(html).toContain('id="policy-tier-1-days"');
    expect(html).not.toContain('id="policy-tier-2-days"');
  });

  it('TP-56 gives every control a label', () => {
    const html = render();
    const controls = [...html.matchAll(/<(?:input|textarea|select)[^>]*\sid="([^"]+)"/gu)].map(
      (match) => match[1],
    );
    const labelled = [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/gu)].map((match) => match[1]);

    expect(controls.length).toBeGreaterThan(0);
    expect([...controls].sort()).toEqual([...labelled].sort());
  });
});
